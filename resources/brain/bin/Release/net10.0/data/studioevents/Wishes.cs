// Studio Events: SMALL THINGS PLAYERS ASKED FOR (plan 6, group H; wishesui.js).
//  - ModExtension_StudioSunShade: a garment (or a gene, or a condition) that protects from the sun. The genes of the game and of other mods that suffer in the sun ask it too.
//  - ModExtension_StudioWings: wings of any kind that really fly: long walks through the air, "Fly there" over walls and water, and caravans that cross mountains and sea.
//  - StudioColonyDef: how the colony lives. Clothes for war and for daily life with one button; the last male and female of a herd are not slaughtered nor hunted.
//  - Conditions SunCovered, Flying, InWarClothes (When.cs); actions Action_Fly and Action_Dress. No Harmony.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using RimWorld;
using RimWorld.Planet;
using UnityEngine;
using Verse;
using Verse.AI;

namespace __NS__
{
    // ========================================================================================================= the sun
    public class ModExtension_StudioSunShade : DefModExtension
    {
        public float covers = 0.5f;   // how much of the sun it stops. From 1 up, among all they wear, the sun does nothing to them
        public override void ResolveReferences(Def parentDef) { base.ResolveReferences(parentDef); LongEventHandler.ExecuteWhenFinished(StudioSun.Hook); }
    }
    public static class StudioSun
    {
        static bool on;
        public static float Cover(Pawn p)
        {
            float a = 0f; if (p == null) return a; float X(Def d) => d?.GetModExtension<ModExtension_StudioSunShade>()?.covers ?? 0f;
            if (p.apparel != null) foreach (var w in p.apparel.WornApparel) a += X(w.def); foreach (var h in p.health.hediffSet.hediffs) a += X(h.def); if (p.genes != null) foreach (var g in p.genes.GenesListForReading) if (g.Active) a += X(g.def);
            return Mathf.Clamp01(a);
        }
        /// <summary>Those who suffer in the sun ask first if they are covered: the genes (slower) and the thoughts of the game, and of any mod that uses the same.</summary>
        public static void Hook()
        {
            if (on) return; on = true; SunHook.cover = Cover;
            foreach (var g in DefDatabase<GeneDef>.AllDefsListForReading) if (g.conditionalStatAffecters != null) for (int i = 0; i < g.conditionalStatAffecters.Count; i++) if (g.conditionalStatAffecters[i].GetType() == typeof(ConditionalStatAffecter_InSunlight)) { var old = g.conditionalStatAffecters[i]; g.conditionalStatAffecters[i] = new ConditionalStatAffecter_StudioSun { statFactors = old.statFactors, statOffsets = old.statOffsets }; }
            foreach (var t in DefDatabase<ThoughtDef>.AllDefsListForReading) if (t.workerClass == typeof(ThoughtWorker_InSunlight)) t.workerClass = typeof(ThoughtWorker_StudioSun);
        }
    }
    public class ConditionalStatAffecter_StudioSun : ConditionalStatAffecter_InSunlight { public override bool Applies(StatRequest req) => base.Applies(req) && !(req.Thing is Pawn p && StudioSun.Cover(p) >= 0.999f); }
    public class ThoughtWorker_StudioSun : ThoughtWorker_InSunlight { protected override ThoughtState CurrentStateInternal(Pawn p) => StudioSun.Cover(p) >= 0.999f ? ThoughtState.Inactive : base.CurrentStateInternal(p); }

    // ========================================================================================================= wings
    public class ModExtension_StudioWings : DefModExtension
    {
        public int minCells = 12;                    // walks shorter than this are done on foot
        public bool drafted = true, daily = true;    // when they fly by themselves
        public bool button = true; public float range = 40f;   // "Fly there": in a straight line, over walls and water
        public bool caravan = true; public float tilesPerDay = 60f; public int tiles = 40; public int carries;   // in a caravan: how fast, how far without landing, how many who cannot fly each one carries
        public HediffDef whileFlying;                // what they have only while they are in the air (faster, harder to hit…)
        public override void ResolveReferences(Def parentDef) { base.ResolveReferences(parentDef); LongEventHandler.ExecuteWhenFinished(StudioWings.Hook); }
    }
    public static class StudioWings
    {
        static bool on; static readonly HashSet<Def> defs = new HashSet<Def>();
        public static ModExtension_StudioWings Of(Pawn p)
        {
            if (p == null || p.Dead) return null; ModExtension_StudioWings X(Def d) => defs.Contains(d) ? d.GetModExtension<ModExtension_StudioWings>() : null;
            if (p.genes != null) foreach (var g in p.genes.GenesListForReading) if (g.Active && X(g.def) is ModExtension_StudioWings a) return a;
            foreach (var h in p.health.hediffSet.hediffs) if (X(h.def) is ModExtension_StudioWings b) return b;
            if (p.apparel != null) foreach (var w in p.apparel.WornApparel) if (X(w.def) is ModExtension_StudioWings c) return c; return null;
        }
        /// <summary>They are in the air now, by themselves or with "Fly there".</summary>
        public static bool InAir(Pawn p) => p.Flying || p.ParentHolder is PawnFlyer;
        public static bool Able(Pawn p) => !p.Downed && p.Awake() && p.health.capacities.CapableOf(PawnCapacityDefOf.Moving);
        public static void Hook()
        {
            foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading.Cast<Def>().Concat(DefDatabase<HediffDef>.AllDefsListForReading).Concat(DefDatabase<GeneDef>.AllDefsListForReading)) if (d.HasModExtension<ModExtension_StudioWings>()) defs.Add(d);
            if (on) return; on = true; FlyHook.inAir = InAir;
            foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading) if (d.race != null && d.comps != null && !d.IsCorpse && !d.comps.Any(c => c.compClass == typeof(CompStudioWings))) d.comps.Add(new CompProperties(typeof(CompStudioWings)));
            var car = WorldObjectDefOf.Caravan; if (!car.comps.Any(c => c.compClass == typeof(WorldObjectComp_StudioFlight))) car.comps.Add(new WorldObjectCompProperties { compClass = typeof(WorldObjectComp_StudioFlight) });
        }
        /// <summary>Takes off if they can; lands if they are flying and "up" is false.</summary>
        public static void Set(Pawn p, bool up) { if (p?.flight == null || !p.Spawned) return; if (up) { if (p.flight.CanFlyNow && Able(p)) { p.flight.StartFlying(); if (p.CurJob != null) p.CurJob.flying = true; } } else if (p.Flying) { p.flight.ForceLand(); if (p.CurJob != null) p.CurJob.flying = false; } }
        public static bool CanLand(Pawn p, IntVec3 c, ModExtension_StudioWings x, out string why)
        {
            why = null; var map = p.Map; if (map == null || !c.InBounds(map) || c.Fogged(map)) { why = StudioSay.T("Nobody has seen that place yet", "Nadie ha visto aún ese sitio"); return false; } if (!c.Standable(map)) { why = StudioSay.T("There is no room to land there", "Ahí no hay sitio para posarse"); return false; } if (!c.InHorDistOf(p.Position, x.range)) { why = StudioSay.T("Too far to fly without landing", "Demasiado lejos para volar sin posarse"); return false; }
            if (p.Position.Roofed(map)) { why = StudioSay.T("There is a roof over their head", "Tiene un techo encima"); return false; } if (c.Roofed(map)) { why = StudioSay.T("There is a roof over that place", "Ese sitio tiene techo"); return false; } if (map.Biome.inVacuum && !p.RaceProps.canFlyInVacuum) { why = StudioSay.T("Without air, wings do nothing", "Sin aire, las alas no sirven"); return false; } return true;
        }
        public static bool FlyTo(Pawn p, IntVec3 c, ModExtension_StudioWings x)
        {
            if (!CanLand(p, c, x, out var _)) return false; bool sel = Find.Selector.IsSelected(p); Set(p, false); var from = p.Position; var map = p.Map; var f = PawnFlyer.MakeFlyer(ThingDefOf.PawnFlyer, p, c, null, null); if (f == null) return false;
            GenSpawn.Spawn(f, c, map); if (sel) Find.Selector.Select(p, false, false); return true;
        }
    }
    /// <summary>On everybody with a body: looks whether they have wings, and lets them use them.</summary>
    public class CompStudioWings : ThingComp
    {
        ModExtension_StudioWings x; int looked = -9999; Pawn P => (Pawn)parent;
        ModExtension_StudioWings X { get { int now = Find.TickManager.TicksGame; if (now - looked > 250 || now < looked) { looked = now; x = StudioWings.Of(P); } return x; } }
        public override void CompTick()
        {
            base.CompTick(); if (!parent.IsHashIntervalTick(20)) return; var p = P; var w = X; if (w == null) { if (had != null) Lose(p); return; } bool up = StudioWings.InAir(p); Feel(p, w, up);
            if (up || !p.Spawned || p.pather == null || !p.pather.Moving || !(p.Drafted ? w.drafted : w.daily) || p.Position.Roofed(p.Map) || !p.flight.CanFlyNow || !StudioWings.Able(p)) return;
            var path = p.pather.curPath; if (path == null || !path.Found || path.NodesLeftCount < w.minCells) return;
            // only as far as the wings last: they never come down in the middle of the water, for the way they walk is one that can be walked
            StudioWings.Set(p, true);
        }
        HediffDef had;
        void Feel(Pawn p, ModExtension_StudioWings w, bool up) { if (w.whileFlying == null) return; if (up && had == null) { had = w.whileFlying; if (!p.health.hediffSet.HasHediff(had)) p.health.AddHediff(had); } else if (!up && had != null) Lose(p); }
        void Lose(Pawn p) { var h = p.health.hediffSet.GetFirstHediffOfDef(had); if (h != null) p.health.RemoveHediff(h); had = null; }
        public override void PostExposeData() { base.PostExposeData(); Scribe_Defs.Look(ref had, "studioWingsHad"); }
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            var p = P; if (!p.Spawned || p.Faction != Faction.OfPlayer) yield break; var w = X; if (w == null || !w.button) yield break;
            var c = new Command_Target { defaultLabel = StudioSay.T("Fly there", "Volar ahí"), defaultDesc = StudioSay.T("In a straight line, over walls, water and people. Neither here nor there can have a roof. Cells: ", "En línea recta, por encima de muros, agua y gente. Ni aquí ni allí puede haber techo. Casillas: ") + w.range.ToString("0"), icon = TexCommand.Attack, targetingParams = new TargetingParameters { canTargetLocations = true, canTargetPawns = false, canTargetBuildings = false, validator = t => t.Cell.InBounds(p.Map) }, onUpdate = t => GenDraw.DrawRadiusRing(p.Position, Mathf.Min(w.range, GenRadial.MaxRadialPatternRadius - 1f)) };
            c.icon = ContentFinder<Texture2D>.Get("UI/Commands/LaunchShip", false) ?? TexCommand.Attack; c.action = t => { if (!StudioWings.CanLand(p, t.Cell, w, out var why)) Messages.Message(why + ".", p, MessageTypeDefOf.RejectInput, false); else StudioWings.FlyTo(p, t.Cell, w); };
            if (!StudioWings.Able(p)) c.Disable(StudioSay.T("They cannot fly now.", "Ahora no puede volar.")); else if (StudioWings.InAir(p) && !p.Flying) c.Disable(StudioSay.T("They are already flying.", "Ya está volando.")); yield return c;
        }
    }
    /// <summary>A caravan where everybody flies, or is carried by somebody who does: from tile to tile in a straight line, over mountains and sea.</summary>
    public class WorldObjectComp_StudioFlight : WorldObjectComp
    {
        PlanetTile to = PlanetTile.Invalid; int next; public bool Flying => to.Valid; public static int hops;
        Caravan C => (Caravan)parent;
        public int Tiles => Wings().DefaultIfEmpty().Min(w => w?.tiles ?? 0); IEnumerable<ModExtension_StudioWings> Wings() => C.PawnsListForReading.Where(p => !p.Downed && !p.Dead).Select(StudioWings.Of).Where(w => w != null && w.caravan);
        int PerTile => Mathf.Max(60, Mathf.RoundToInt(60000f / Mathf.Max(1f, Wings().DefaultIfEmpty().Min(w => w?.tilesPerDay ?? 30f))));
        public string Problem()
        {
            var l = Wings().ToList(); int all = C.PawnsListForReading.Count(p => !p.Dead); if (l.Count == 0) return StudioSay.T("Nobody in this caravan can fly.", "Nadie de esta caravana puede volar."); if (l.Sum(w => 1 + w.carries) < all) return StudioSay.T("Those who fly cannot carry everybody who does not: ", "Los que vuelan no pueden llevar a todos los que no: ") + (all - l.Count); if (C.ImmobilizedByMass) return StudioSay.T("The caravan carries too much weight.", "La caravana lleva demasiado peso."); return null;
        }
        public bool Fly(PlanetTile t)
        {
            if (Problem() != null || !t.Valid || t.Layer != C.Tile.Layer || Find.World.Impassable(t) || t == C.Tile || Find.WorldGrid.ApproxDistanceInTiles(C.Tile, t) > Tiles) return false; C.pather.StopDead(); to = t; next = PerTile; return true;
        }
        static readonly List<PlanetTile> near = new List<PlanetTile>();
        public override void CompTickInterval(int delta)
        {
            base.CompTickInterval(delta); if (!Flying) return; var c = C; if (c.pather.Moving) { to = PlanetTile.Invalid; return; }   // another order: they come down and walk
            bool land = !Find.World.Impassable(c.Tile); if (land && (c.NightResting || c.pather.Paused)) return; if (land && Problem() is string why) { Down(why); return; }
            next -= delta; if (next > 0) return; next = PerTile; near.Clear(); Find.WorldGrid.GetTileNeighbors(c.Tile, near); var goal = Find.WorldGrid.GetTileCenter(to); var best = near.MinBy(n => (Find.WorldGrid.GetTileCenter(n) - goal).sqrMagnitude); c.Tile = best; hops++;
            if (best == to) { to = PlanetTile.Invalid; if (c.Faction == Faction.OfPlayer) Messages.Message(c.LabelCap + StudioSay.T(" has landed.", " se ha posado."), c, MessageTypeDefOf.TaskCompletion, false); }
        }
        void Down(string why) { to = PlanetTile.Invalid; Messages.Message(C.LabelCap + StudioSay.T(" had to land: ", " ha tenido que posarse: ") + why, C, MessageTypeDefOf.NegativeEvent, false); }
        public override string CompInspectStringExtra() => Flying ? StudioSay.T("Flying. Tiles left: ", "Volando. Casillas que faltan: ") + Mathf.CeilToInt(Find.WorldGrid.ApproxDistanceInTiles(C.Tile, to)) : null;
        public override void PostExposeData() { base.PostExposeData(); Scribe_Values.Look(ref to, "studioFlyTo", PlanetTile.Invalid); Scribe_Values.Look(ref next, "studioFlyNext"); }
        public override IEnumerable<Gizmo> GetGizmos()
        {
            var c = C; if (c.Faction != Faction.OfPlayer || !Wings().Any()) yield break; var icon = ContentFinder<Texture2D>.Get("UI/Commands/LaunchShip", false) ?? TexCommand.Attack;
            if (Flying) { var s = new Command_Action { defaultLabel = StudioSay.T("Land here", "Posarse aquí"), defaultDesc = StudioSay.T("They come down on this tile.", "Bajan en esta casilla."), icon = icon, action = () => to = PlanetTile.Invalid }; if (Find.World.Impassable(c.Tile)) s.Disable(StudioSay.T("There is nowhere to stand here: they have to fly on.", "Aquí no hay dónde posarse: tienen que seguir.")); yield return s; yield break; }
            var g = new Command_Action { defaultLabel = StudioSay.T("Fly to…", "Volar a…"), defaultDesc = StudioSay.T("In a straight line, over mountains and sea. Tiles without landing: ", "En línea recta, sobre montañas y mar. Casillas sin posarse: ") + Tiles, icon = icon, action = () => Find.WorldTargeter.BeginTargeting(t => { if (Fly(t.Tile)) return true; Messages.Message(StudioSay.T("They cannot land there, or it is too far.", "Ahí no pueden posarse, o está demasiado lejos."), MessageTypeDefOf.RejectInput, false); return false; }, true, null, false, () => GenDraw.DrawWorldRadiusRing(c.Tile, Tiles), t => t.Tile.Valid ? Mathf.RoundToInt(Find.WorldGrid.ApproxDistanceInTiles(c.Tile, t.Tile)) + " / " + Tiles : "") }; var no = Problem(); if (no != null) g.Disable(no); yield return g;
        }
    }
    /// <summary>They take off, or come down.</summary>
    public class Action_Fly : EventAction { public bool up = true; public override void Do(EventContext c, Thing t) { if (t is Pawn p) StudioWings.Set(p, up); } }

    // ========================================================================================================= how the colony lives
    public class StudioWarClothes { public bool auto = true, weapon = true, choose = true; public float backHours = 2f; }   // auto: when enemies come; choose: whoever has saved none takes the best armour in the store
    public class StudioHerdGuard { public int males = 1, females = 1; public bool tame = true, wild; public List<ThingDef> kinds = new List<ThingDef>(); }
    public class StudioColonyDef : Def
    {
        public StudioWarClothes clothes; public StudioHerdGuard herds;
        public override void ResolveReferences() { base.ResolveReferences(); LongEventHandler.ExecuteWhenFinished(StudioColony.Hook); }
        public override IEnumerable<string> ConfigErrors() { foreach (var e in base.ConfigErrors()) yield return e; if (clothes == null && herds == null) yield return "does nothing: it has neither clothes nor herds"; }
    }
    public static class StudioColony
    {
        public static StudioWarClothes Clothes => DefDatabase<StudioColonyDef>.AllDefsListForReading.Select(d => d.clothes).FirstOrDefault(c => c != null);
        public static GameComponent_StudioColony Now => Current.Game?.GetComponent<GameComponent_StudioColony>();
        public static void Hook()
        {
            WarHook.dressed = p => p.GetComp<CompStudioWar>()?.atWar ?? false; if (Clothes == null) return;
            foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading) if (d.race != null && d.race.Humanlike && !d.IsCorpse && d.comps != null && !d.comps.Any(c => c.compClass == typeof(CompStudioWar))) d.comps.Add(new CompProperties(typeof(CompStudioWar)));
        }
    }
    /// <summary>On each person: what they wear to war and what they wore before.</summary>
    public class CompStudioWar : ThingComp
    {
        public List<Thing> war = new List<Thing>(), daily = new List<Thing>(), lent = new List<Thing>(); public Thing gun, tool; public bool atWar; Pawn P => (Pawn)parent;
        public override void PostExposeData()
        {
            base.PostExposeData(); Scribe_Values.Look(ref atWar, "studioAtWar"); Scribe_Collections.Look(ref war, "studioWar", LookMode.Reference); Scribe_Collections.Look(ref daily, "studioDaily", LookMode.Reference); Scribe_Collections.Look(ref lent, "studioLent", LookMode.Reference); Scribe_References.Look(ref gun, "studioWarGun"); Scribe_References.Look(ref tool, "studioDailyTool");
            if (Scribe.mode == LoadSaveMode.PostLoadInit) foreach (var f in new Action[] { () => war = Clean(war), () => daily = Clean(daily), () => lent = Clean(lent) }) f();
        }
        static List<Thing> Clean(List<Thing> l) { l = l ?? new List<Thing>(); l.RemoveAll(t => t == null || t.Destroyed); return l; }
        public void Remember() { war = P.apparel.WornApparel.Cast<Thing>().ToList(); gun = P.equipment?.Primary; atWar = true; Messages.Message(P.LabelShortCap + StudioSay.T(" will go to war dressed like this.", " irá a la guerra con esta ropa."), P, MessageTypeDefOf.TaskCompletion, false); }
        bool Here(Thing t) => t is Apparel && t.Spawned && t.Map == P.Map && !t.IsBurning() && P.CanReserveAndReach(t, PathEndMode.ClosestTouch, Danger.Deadly) && ApparelUtility.HasPartsToWear(P, t.def);
        /// <summary>The best armour in the store, piece by piece, without two that cannot be worn together.</summary>
        List<Thing> Best()
        {
            var out_ = new List<Thing>(); var body = P.RaceProps.body; float Hard(Thing a) => a.GetStatValue(StatDefOf.ArmorRating_Sharp) + a.GetStatValue(StatDefOf.ArmorRating_Blunt) * 0.4f; float Good(Thing a) => Hard(a) * a.def.apparel.HumanBodyCoverage;   // a helmet covers little, but it is armour too
            var l = P.Map.listerThings.ThingsInGroup(ThingRequestGroup.Apparel).Where(a => !a.IsForbidden(P) && a.def.apparel.PawnCanWear(P) && EquipmentUtility.CanEquip(a, P) && !((Apparel)a).WornByCorpse && Hard(a) > 0.25f && Here(a) && !Others(a)).Concat(P.apparel.WornApparel).OrderByDescending(Good);
            foreach (var a in l) if (Hard(a) > 0.25f && out_.All(b => ApparelUtility.CanWearTogether(a.def, b.def, body))) out_.Add(a); return out_;
        }
        bool Others(Thing a) => P.Map.mapPawns.FreeColonistsSpawned.Any(q => q != P && q.GetComp<CompStudioWar>() is CompStudioWar w && (w.war.Contains(a) || w.lent.Contains(a)));
        public bool Change(bool toWar)
        {
            var p = P; if (!p.Spawned || p.Downed || !p.Awake() || p.apparel == null || toWar == atWar) return false; var C = StudioColony.Clothes; if (C == null) return false; war = Clean(war); daily = Clean(daily);
            var want = toWar ? war.ToList() : daily.ToList(); if (toWar && want.Count == 0 && C.choose) want = Best(); if (toWar && want.Count == 0) { Messages.Message(p.LabelShortCap + StudioSay.T(" has nothing to wear to war.", " no tiene qué ponerse para la guerra."), p, MessageTypeDefOf.RejectInput, false); return false; }
            var worn = p.apparel.WornApparel.Cast<Thing>().ToList(); var jobs = new List<Job>(); if (toWar) { daily = worn; tool = p.equipment?.Primary; lent = want.ToList(); } atWar = toWar;
            var put = want.Where(t => !worn.Contains(t) && Here(t)).ToList(); var body = p.RaceProps.body;
            // what is in the way comes off by itself when the other is put on; what is only for war is taken to the store
            if (!toWar) foreach (var a in worn.Where(a => lent.Contains(a) && !want.Contains(a) && !p.apparel.IsLocked((Apparel)a))) { p.outfits?.forcedHandler?.SetForced((Apparel)a, false); if (put.All(b => ApparelUtility.CanWearTogether(a.def, b.def, body))) { var off = JobMaker.MakeJob(JobDefOf.RemoveApparel, a); off.haulDroppedApparel = true; jobs.Add(off); } }
            foreach (var t in put) jobs.Add(JobMaker.MakeJob(JobDefOf.Wear, t));
            if (C.weapon) { var g = toWar ? gun : tool; if (g is ThingWithComps && !g.Destroyed && g != p.equipment?.Primary && g.Spawned && g.Map == p.Map && p.CanReserveAndReach(g, PathEndMode.ClosestTouch, Danger.Deadly)) jobs.Add(JobMaker.MakeJob(JobDefOf.Equip, g)); }
            bool first = true; foreach (var j in jobs) { j.playerForced = true; p.jobs.TryTakeOrderedJob(j, JobTag.ChangingApparel, !first); first = false; } if (!toWar) lent.Clear(); return true;
        }
        // the clothes for war stay on: the outfit the player chose for daily life does not change them
        public override void CompTick() { base.CompTick(); if (!atWar || !parent.IsHashIntervalTick(120) || P.apparel == null) return; var f = P.outfits?.forcedHandler; if (f != null) foreach (var a in P.apparel.WornApparel) if (lent.Contains(a) && !f.IsForced(a)) f.SetForced(a, true); }
        static Texture2D icon; static Texture2D Icon => icon ?? (icon = ContentFinder<Texture2D>.Get("UI/Commands/Draft"));
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            if (!P.IsColonistPlayerControlled || StudioColony.Clothes == null) yield break; yield return new Command_StudioWar { comp = this, defaultLabel = atWar ? StudioSay.T("Daily clothes", "Ropa de diario") : StudioSay.T("Dress for war", "Vestir de guerra"), defaultDesc = atWar ? StudioSay.T("They put on again what they wore before.", "Se pone otra vez lo que llevaba antes.") : StudioSay.T("They put on their clothes for war. Right click: what they wear now is what they will go to war in.", "Se pone su ropa de guerra. Clic derecho: lo que lleva ahora será su ropa de guerra."), icon = Icon, groupKey = 72163300 + (atWar ? 1 : 0), action = () => Change(!atWar) };
        }
    }
    public class Command_StudioWar : Command_Action
    {
        public CompStudioWar comp;
        public override IEnumerable<FloatMenuOption> RightClickFloatMenuOptions { get { yield return new FloatMenuOption(StudioSay.T("What they wear now is for war", "Lo que lleva ahora es para la guerra"), comp.Remember); yield return new FloatMenuOption(StudioSay.T("Forget it: they take the best there is", "Olvidarlo: que coja lo mejor que haya"), () => { comp.war.Clear(); comp.gun = null; }); } }
    }
    public class Action_Dress : EventAction
    {
        public bool war = true, everybody;
        public override void Do(EventContext c, Thing t) { if (everybody) { var m = t?.MapHeld ?? Find.CurrentMap; if (m != null) foreach (var p in m.mapPawns.FreeColonistsSpawned.ToList()) p.GetComp<CompStudioWar>()?.Change(war); } else (t as Pawn)?.GetComp<CompStudioWar>()?.Change(war); }
    }
    public class GameComponent_StudioColony : GameComponent
    {
        Dictionary<int, int> last = new Dictionary<int, int>(); List<int> k1, k2; HashSet<int> told = new HashSet<int>(); static List<StudioHerdGuard> guards;
        public GameComponent_StudioColony(Game g) { }
        public override void ExposeData() { base.ExposeData(); Scribe_Collections.Look(ref last, "studioWarSince", LookMode.Value, LookMode.Value, ref k1, ref k2); last = last ?? new Dictionary<int, int>(); }
        public override void GameComponentTick()
        {
            int now = Find.TickManager.TicksGame; if (now % 60 != 31) return; guards = guards ?? DefDatabase<StudioColonyDef>.AllDefsListForReading.Where(d => d.herds != null).Select(d => d.herds).ToList(); var C = StudioColony.Clothes;
            foreach (var m in Find.Maps) { if (guards.Count > 0 && now % 120 == 31) foreach (var g in guards) Guard(m, g); if (C != null && C.auto && m.IsPlayerHome) War(m, C, now); }
        }
        void War(Map m, StudioWarClothes C, int now)
        {
            bool danger = GenHostility.AnyHostileActiveThreatToPlayer(m, true); bool was = last.ContainsKey(m.uniqueID); if (danger) { last[m.uniqueID] = now; if (!was) foreach (var p in m.mapPawns.FreeColonistsSpawned.ToList()) if (!p.Drafted && !p.WorkTagIsDisabled(WorkTags.Violent)) p.GetComp<CompStudioWar>()?.Change(true); }
            else if (was && now - last[m.uniqueID] > C.backHours * 2500f) { last.Remove(m.uniqueID); foreach (var p in m.mapPawns.FreeColonistsSpawned.ToList()) if (!p.Drafted) p.GetComp<CompStudioWar>()?.Change(false); }
        }
        /// <summary>The orders that would kill the last ones are taken back, and the game's own limits never go below what is kept.</summary>
        void Guard(Map m, StudioHerdGuard g)
        {
            bool Mine(ThingDef d) => g.kinds.NullOrEmpty() || g.kinds.Contains(d); var dm = m.designationManager;
            if (g.tame) foreach (var c in m.autoSlaughterManager.configs) if (Mine(c.animal))
            {
                bool ch = false; if (c.maxMales >= 0 && c.maxMales < g.males) { c.maxMales = g.males; c.uiMaxMalesBuffer = null; ch = true; } if (c.maxFemales >= 0 && c.maxFemales < g.females) { c.maxFemales = g.females; c.uiMaxFemalesBuffer = null; ch = true; }
                if (c.maxTotal >= 0 && c.maxTotal < g.males + g.females) { c.maxTotal = g.males + g.females; c.uiMaxTotalBuffer = null; ch = true; } if (ch) m.autoSlaughterManager.Notify_ConfigChanged();
            }
            foreach (var wild in new[] { false, true })
            {
                if (!(wild ? g.wild : g.tame)) continue; var order = wild ? DesignationDefOf.Hunt : DesignationDefOf.Slaughter; var asked = dm.SpawnedDesignationsOfDef(order).Select(q => q.target.Thing as Pawn).Where(p => p != null && Mine(p.def) && (wild ? p.Faction == null : p.Faction == Faction.OfPlayer)).ToList(); if (asked.Count == 0) continue;
                foreach (var kind in asked.GroupBy(p => (p.def, p.gender)))
                {
                    int keep = kind.Key.gender == Gender.Male ? g.males : kind.Key.gender == Gender.Female ? g.females : 0; if (keep <= 0) continue;
                    var herd = m.mapPawns.AllPawnsSpawned.Where(p => p.def == kind.Key.def && p.gender == kind.Key.gender && !p.Downed && (wild ? p.Faction == null : p.Faction == Faction.OfPlayer)).ToList(); bool Grown(Pawn p) => p.ageTracker.CurLifeStage.reproductive;
                    int safe = herd.Count(p => !kind.Contains(p) && Grown(p)); foreach (var p in kind.OrderByDescending(Grown).ThenBy(p => p.ageTracker.AgeBiologicalTicks)) { if (safe >= keep) break; safe++; dm.TryRemoveDesignationOn(p, order); if (told.Add(p.thingIDNumber)) Messages.Message(p.LabelShortCap + ": " + (p.gender == Gender.Male ? StudioSay.T("one of the last males of the herd. ", "uno de los últimos machos del rebaño. ") : StudioSay.T("one of the last females of the herd. ", "una de las últimas hembras del rebaño. ")) + (wild ? StudioSay.T("It will not be hunted.", "No se cazará.") : StudioSay.T("It will not be slaughtered.", "No se sacrificará.")), p, MessageTypeDefOf.NeutralEvent, false); }
                }
            }
        }
    }
}
