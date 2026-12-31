// Studio Events, part 29: THE STAND HELPERS (round V) - tools for stands and for much else.
//  - S-b BOND: HediffCompProperties_StudioStand on a hediff (given by a gene, a trait rule, an arrow item...): its person
//    can summon a being bound to them (one kind, or rolled once from a pool and kept). The being stays within the user's
//    range (comes back, or vanishes beyond it), shares the damage it takes with the user, goes away when the user is
//    downed or dies, heals while away, and is controlled in one of three ways: by itself (it fights enemies near its
//    user), selected and commanded (its own buttons: attack, go there, come back), or only through its user (buttons on
//    the user). Summon / dismiss buttons on the user; a cooldown; it can come out by itself when the user is drafted.
//  - S-c Action_SummonWeapon: a weapon appears in the hands for a while (the old one waits in the inventory and comes
//    back); it vanishes when dropped or when the time is up.
//  - S-d Action_Summon takes a pool (Abilities.cs): a random creature of any kind, modded ones too.
//  - S-e the "kills someone" trigger (StudioEvents.cs), S-f the new hit effects (Armory.cs), S-g only those with the gift
//    see stands (harmony/StandSight.cs, with "Use Harmony": the others can't target them).
//  - Action_HitEffect: any hit effect (the 32 of "what the projectile does") done by a rule.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using RimWorld.Planet;
using UnityEngine;
using Verse;
using Verse.AI;

namespace __NS__
{
    public enum StandControl { Independent, Commanded, ThroughUser }

    public class HediffCompProperties_StudioStand : HediffCompProperties
    {
        public PawnKindDef kind;              // the being (or `pool`: rolled once for this person and kept)
        public StudioPool pool;
        public StudioPool names;              // a name for it from a pool of words (empty: its kind's)
        public float range = 6f;              // cells from the user
        public bool vanishBeyond = false;     // beyond the range: it vanishes (true) or comes back to the user (false)
        public float shareDamage = 0.5f;      // the part of the damage it takes that the user takes too
        public bool goneWhenDowned = true;    // the user downed or dead: it goes away
        public StandControl control = StandControl.ThroughUser;
        public bool guardByDefault = true;    // it attacks enemies near its user by itself
        public bool summonWhenDrafted = false;
        public int cooldownTicks = 600;       // between a dismiss and the next summon
        public float healPerHour = 10f;       // healed while away
        public List<HediffDef> seenByHediffs; // S-g (with Harmony): who can see / target it besides those with this hediff
        public List<GeneDef> seenByGenes;
        public bool onlyGiftedSee = true;
        [MustTranslate] public string summonLabel = "Summon {0}";
        [MustTranslate] public string dismissLabel = "Dismiss {0}";
        public string iconPath;
        public HediffCompProperties_StudioStand() { compClass = typeof(HediffComp_StudioStand); }
        public IEnumerable<PawnKindDef> Kinds()
        {
            if (kind != null) yield return kind;
            if (pool != null) foreach (var e in pool.Entries) { if (e.source != PoolSource.None) foreach (var d in e.Members) yield return d as PawnKindDef ?? DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(k => k.race == d); else if (e.Def is PawnKindDef k) yield return k; else if (e.Def is ThingDef td && td.race != null) yield return DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(x => x.race == td); }
        }
    }

    public class HediffComp_StudioStand : HediffComp
    {
        public Pawn stand; public PawnKindDef rolledKind; public bool outNow, guard = true; public int readyAt, awaySince;
        public LocalTargetInfo order = LocalTargetInfo.Invalid; bool orderIsMove; bool wasDrafted; bool started;
        public HediffCompProperties_StudioStand Props => (HediffCompProperties_StudioStand)props;
        string Name => stand?.LabelShort ?? (rolledKind ?? Props.kind)?.label ?? "stand";
        Texture2D Icon => Props.iconPath.NullOrEmpty() ? (rolledKind ?? Props.kind)?.race?.uiIcon ?? BaseContent.BadTex : ContentFinder<Texture2D>.Get(Props.iconPath, false) ?? BaseContent.BadTex;

        public override void CompPostTick(ref float severityAdjustment) { base.CompPostTick(ref severityAdjustment); if (Pawn.IsHashIntervalTick(30)) Tick30(); }
        public override void CompPostTickInterval(ref float severityAdjustment, int delta) { base.CompPostTickInterval(ref severityAdjustment, delta); if (Pawn.IsHashIntervalTick(30, delta)) Tick30(); }

        void Tick30()
        {
            if (!started) { started = true; guard = Props.guardByDefault; }
            var u = Pawn;
            if (Props.summonWhenDrafted && u.Drafted && !wasDrafted && !outNow && Ready) Summon();
            wasDrafted = u.Drafted;
            if (!outNow) return;
            if (stand == null || stand.Destroyed || stand.Dead) { stand = stand != null && stand.Dead ? null : stand; outNow = false; readyAt = Find.TickManager.TicksGame + Props.cooldownTicks; return; }
            if (!u.Spawned || u.Dead || (Props.goneWhenDowned && u.Downed) || stand.Downed || stand.Map != u.Map) { Dismiss(); return; }
            if (!stand.Spawned) { outNow = false; return; }
            float d = stand.Position.DistanceTo(u.Position);
            if (d > Props.range)
            {
                if (Props.vanishBeyond) { Dismiss(); return; }
                var c = CellFinder.RandomClosewalkCellNear(u.Position, u.Map, 2);
                FleckMaker.Static(stand.Position, stand.Map, FleckDefOf.PsycastSkipInnerExit, 0.8f);
                StudioHits.Move(stand, c);
                if (Prefs.DevMode && SelfTest.On) StudioStandTest.pulledBack++;
            }
            Behave(u);
        }
        public bool Ready => Find.TickManager.TicksGame >= readyAt;

        void Behave(Pawn u)
        {
            var cur = stand.CurJob;
            bool fighting = cur != null && (cur.def == JobDefOf.AttackMelee || cur.def == JobDefOf.AttackStatic) && cur.targetA.Thing is Pawn tp && !tp.Dead && !tp.Downed;
            // an order (attack that / go there) first
            if (order.IsValid)
            {
                if (order.Thing is Pawn op && (op.Dead || op.Downed || !op.Spawned)) order = LocalTargetInfo.Invalid;
                else if (orderIsMove) { if (stand.Position == order.Cell) order = LocalTargetInfo.Invalid; else if (cur?.def != JobDefOf.Goto) Take(JobMaker.MakeJob(JobDefOf.Goto, order)); return; }
                else { if (!fighting) Attack(order.Thing); return; }
            }
            if (fighting) return;
            // guarding: the nearest enemy near the user
            if (guard || Props.control == StandControl.Independent)
            {
                var foe = u.Map.mapPawns.AllPawnsSpawned.Where(q => !q.Dead && !q.Downed && q.HostileTo(u) && q.Position.DistanceTo(u.Position) <= Props.range + 2f).OrderBy(q => q.Position.DistanceToSquared(stand.Position)).FirstOrDefault();
                if (foe != null) { Attack(foe); return; }
            }
            // else close to the user
            if (stand.Position.DistanceTo(u.Position) > 2.9f && cur?.def != JobDefOf.FollowClose)
            {
                var j = JobMaker.MakeJob(JobDefOf.FollowClose, u); j.followRadius = 2f; j.expiryInterval = 200; j.checkOverrideOnExpire = true;
                Take(j);
            }
        }
        void Attack(Thing t)
        {
            if (t == null) return;
            var verb = stand.TryGetAttackVerb(t, false);
            var j = JobMaker.MakeJob(verb != null && !verb.IsMeleeAttack ? JobDefOf.AttackStatic : JobDefOf.AttackMelee, t);
            j.killIncappedTarget = false; j.expiryInterval = 400; j.checkOverrideOnExpire = true;
            Take(j);
            if (Prefs.DevMode && SelfTest.On) StudioStandTest.attacks++;
        }
        void Take(Job j) { j.playerForced = true; stand.jobs?.StartJob(j, JobCondition.InterruptForced, null, false, true); }

        public void Summon()
        {
            var u = Pawn;
            if (!u.Spawned || outNow || !Ready) return;
            if (stand == null || stand.Dead || stand.Destroyed)
            {
                var k = Props.kind;
                if (k == null && Props.pool != null)
                {
                    if (rolledKind == null) { var pick = Props.pool.RollOne(); rolledKind = pick?.def as PawnKindDef ?? (pick?.def is ThingDef td && td.race != null ? DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(x => x.race == td) : null); }
                    k = rolledKind;
                }
                if (k == null) { Messages.Message("No kind to summon for " + parent.LabelCap, u, MessageTypeDefOf.RejectInput, false); return; }
                stand = PawnGenerator.GeneratePawn(new PawnGenerationRequest(k, u.Faction, forceGenerateNewPawn: true, canGeneratePawnRelations: false, colonistRelationChanceFactor: 0f));
                var nm = Props.names?.RollOne();
                if (nm != null) stand.Name = new NameSingle(nm.Label);
                stand.workSettings?.DisableAll();
            }
            else
            {
                if (Find.WorldPawns.Contains(stand)) Find.WorldPawns.RemovePawn(stand);
                // healed while away
                float hours = (Find.TickManager.TicksGame - awaySince) / 2500f;
                if (hours > 0f) StudioHits.HealBy(stand, hours * Props.healPerHour + 0.01f);
            }
            var at = CellFinder.RandomClosewalkCellNear(u.Position, u.Map, 1);
            GenSpawn.Spawn(stand, at, u.Map);
            if (stand.Faction != u.Faction) stand.SetFaction(u.Faction);
            FleckMaker.Static(at, u.Map, FleckDefOf.PsycastSkipInnerExit, 1.2f);
            StudioStands.Register(stand, this);
            outNow = true;
            if (Prefs.DevMode) Log.Message("[Studio Events] " + u.LabelShort + " summons " + stand.LabelShort);
            if (Prefs.DevMode && SelfTest.On) StudioStandTest.summoned++;
        }
        public void Dismiss()
        {
            outNow = false; order = LocalTargetInfo.Invalid;
            readyAt = Find.TickManager.TicksGame + Props.cooldownTicks;
            awaySince = Find.TickManager.TicksGame;
            if (stand == null || stand.Destroyed) return;
            if (stand.Dead) { stand = null; return; }
            if (stand.Spawned) { FleckMaker.Static(stand.Position, stand.Map, FleckDefOf.PsycastSkipInnerExit, 1f); stand.DeSpawn(); }
            if (!Find.WorldPawns.Contains(stand)) Find.WorldPawns.PassToWorld(stand, PawnDiscardDecideMode.KeepForever);
            if (Prefs.DevMode && SelfTest.On) StudioStandTest.dismissed++;
        }
        public void Order(LocalTargetInfo t, bool move) { order = t; orderIsMove = move; }

        public override IEnumerable<Gizmo> CompGetGizmos()
        {
            if (Pawn.Faction != Faction.OfPlayer) yield break;
            string n = Name;
            if (!outNow)
            {
                var s = new Command_Action { defaultLabel = Props.summonLabel.Replace("{0}", n), icon = Icon, action = Summon };
                if (!Ready) s.Disable(((readyAt - Find.TickManager.TicksGame) / 60f).ToString("0") + " s");
                if (!Pawn.Spawned || Pawn.Downed) s.Disable("not now");
                yield return s;
                yield break;
            }
            yield return new Command_Action { defaultLabel = Props.dismissLabel.Replace("{0}", n), icon = Icon, action = Dismiss };
            if (Props.control == StandControl.ThroughUser)
                foreach (var g in StudioStands.Orders(this, Icon)) yield return g;
        }
        public override string CompLabelInBracketsExtra => outNow ? stand?.LabelShort : null;
        public override void CompPostPostRemoved() { base.CompPostPostRemoved(); if (outNow) Dismiss(); }
        public override void Notify_PawnDied(DamageInfo? dinfo, Hediff culprit = null) { base.Notify_PawnDied(dinfo, culprit); if (outNow) Dismiss(); }
        public override void CompExposeData()
        {
            base.CompExposeData();
            Scribe_References.Look(ref stand, "studioStand", true);
            Scribe_Defs.Look(ref rolledKind, "studioStandKind");
            Scribe_Values.Look(ref outNow, "studioStandOut"); Scribe_Values.Look(ref guard, "studioStandGuard", true);
            Scribe_Values.Look(ref readyAt, "studioStandReady"); Scribe_Values.Look(ref awaySince, "studioStandAway");
            Scribe_Values.Look(ref started, "studioStandStarted");
            if (Scribe.mode == LoadSaveMode.PostLoadInit && stand != null && outNow) StudioStands.Register(stand, this);
        }
    }

    /// <summary>On every race a stand can be (added at start-up): its own buttons when commanded, the shared damage.</summary>
    public class CompProperties_StudioStandBody : CompProperties { public CompProperties_StudioStandBody() { compClass = typeof(CompStudioStandBody); } }
    public class CompStudioStandBody : ThingComp
    {
        static bool sharing;
        HediffComp_StudioStand Owner => StudioStands.OwnerOf(parent as Pawn);
        public override void PostPostApplyDamage(DamageInfo dinfo, float totalDamageDealt)
        {
            base.PostPostApplyDamage(dinfo, totalDamageDealt);
            var o = Owner; if (o == null || sharing || totalDamageDealt <= 0f || o.Props.shareDamage <= 0f) return;
            var u = o.Pawn; if (u == null || u.Dead) return;
            sharing = true;
            try { u.TakeDamage(new DamageInfo(dinfo.Def ?? DamageDefOf.Blunt, totalDamageDealt * o.Props.shareDamage, 0f, -1f, dinfo.Instigator)); if (Prefs.DevMode && SelfTest.On) StudioStandTest.shared++; }
            finally { sharing = false; }
        }
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            var o = Owner; if (o == null || parent.Faction != Faction.OfPlayer) yield break;
            if (o.Props.control == StandControl.Commanded) foreach (var g in StudioStands.Orders(o, parent.def.uiIcon)) yield return g;
            yield return new Command_Action { defaultLabel = o.Props.dismissLabel.Replace("{0}", parent.LabelShort), icon = parent.def.uiIcon ?? BaseContent.BadTex, action = o.Dismiss };
        }
        public override string CompInspectStringExtra() { var o = Owner; return o == null ? null : "Bound to " + o.Pawn.LabelShort + " (range " + o.Props.range.ToString("0") + ")"; }
    }

    public static class StudioStands
    {
        static readonly Dictionary<Pawn, HediffComp_StudioStand> owners = new Dictionary<Pawn, HediffComp_StudioStand>();
        public static void Register(Pawn s, HediffComp_StudioStand o) { if (s != null) owners[s] = o; }
        public static HediffComp_StudioStand OwnerOf(Pawn s) => s != null && owners.TryGetValue(s, out var o) && o.outNow && o.stand == s && !o.Pawn.Dead ? o : null;
        public static bool IsStand(Pawn s) => OwnerOf(s) != null;
        /// <summary>S-g: does this viewer have the gift (the same hediff, or one / a gene the stand lists)?</summary>
        public static bool CanSee(Pawn viewer, Pawn s)
        {
            var o = OwnerOf(s); if (o == null || !o.Props.onlyGiftedSee || viewer == null) return true;
            if (viewer == o.Pawn || viewer == s || IsStand(viewer)) return true;
            var hs = viewer.health?.hediffSet; if (hs == null) return false;
            if (hs.HasHediff(o.parent.def)) return true;
            if (o.Props.seenByHediffs != null && o.Props.seenByHediffs.Any(h => hs.HasHediff(h))) return true;
            if (o.Props.seenByGenes != null && viewer.genes != null && o.Props.seenByGenes.Any(g => viewer.genes.HasActiveGene(g))) return true;
            return false;
        }
        public static IEnumerable<Gizmo> Orders(HediffComp_StudioStand o, Texture2D icon)
        {
            icon = icon ?? BaseContent.BadTex;
            yield return new Command_Target { defaultLabel = "Attack…", defaultDesc = o.stand?.LabelShort + " attacks the one you click.", icon = icon, targetingParams = TargetingParameters.ForAttackAny(), action = (LocalTargetInfo t) => o.Order(t, false) };
            yield return new Command_Target { defaultLabel = "Go there…", icon = icon, targetingParams = new TargetingParameters { canTargetLocations = true, canTargetPawns = false, canTargetBuildings = false }, action = (LocalTargetInfo t) => o.Order(t, true) };
            yield return new Command_Action { defaultLabel = "Come back", icon = icon, action = () => o.Order(LocalTargetInfo.Invalid, false) };
            yield return new Command_Toggle { defaultLabel = "Guard", defaultDesc = "Attack enemies near its user by itself.", icon = icon, isActive = () => o.guard, toggleAction = () => o.guard = !o.guard };
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioStandStartup
    {
        static StudioStandStartup()
        {
            var props = DefDatabase<HediffDef>.AllDefsListForReading.Where(h => h.comps != null).SelectMany(h => h.comps.OfType<HediffCompProperties_StudioStand>()).ToList();
            if (props.Count == 0) return;
            int n = 0;
            foreach (var race in props.SelectMany(p => p.Kinds()).Where(k => k?.race != null).Select(k => k.race).Distinct())
            {
                if (race.comps == null) race.comps = new List<CompProperties>();
                if (!race.comps.Any(c => c is CompProperties_StudioStandBody)) { race.comps.Add(new CompProperties_StudioStandBody()); n++; }
            }
            if (Prefs.DevMode) Log.Message("[Studio Events] stands: " + props.Count + " kinds of bond, the stand part on " + n + " races");
        }
    }

    // ---- S-c: a weapon into the hands for a while ----
    public class Action_SummonWeapon : EventAction
    {
        public ThingDef weapon; public StudioPool pool; public ThingDef stuff;
        public QualityCategory quality = QualityCategory.Normal;
        public float hours = 1f;              // 0 = it stays
        public override void Do(EventContext c, Thing t)
        {
            if (!(t is Pawn p) || p.equipment == null || p.Dead) return;
            var d = weapon ?? pool?.RollOne()?.def as ThingDef;
            if (d == null || !d.IsWeapon) return;
            var w = (ThingWithComps)ThingMaker.MakeThing(d, d.MadeFromStuff ? (stuff ?? GenStuff.DefaultStuffFor(d)) : null);
            w.TryGetComp<CompQuality>()?.SetQuality(quality, ArtGenerationContext.Colony);
            var old = p.equipment.Primary;
            if (old != null) p.equipment.TryTransferEquipmentToContainer(old, p.inventory.innerContainer);
            p.equipment.AddEquipment(w);
            if (p.Spawned) FleckMaker.Static(p.Position, p.Map, FleckDefOf.PsycastSkipInnerExit, 0.8f);
            GameComponent_StudioSummonedWeapons.Add(p, w, old, hours > 0f ? Mathf.RoundToInt(hours * 2500f) : -1);
            if (Prefs.DevMode && SelfTest.On) StudioStandTest.weapons++;
        }
    }
    public class GameComponent_StudioSummonedWeapons : GameComponent
    {
        public class Entry : IExposable
        {
            public Pawn pawn; public ThingWithComps weapon, old; public int until;
            public void ExposeData() { Scribe_References.Look(ref pawn, "pawn"); Scribe_References.Look(ref weapon, "weapon"); Scribe_References.Look(ref old, "old"); Scribe_Values.Look(ref until, "until"); }
        }
        public List<Entry> list = new List<Entry>();
        public GameComponent_StudioSummonedWeapons(Game g) { }
        public static void Add(Pawn p, ThingWithComps w, ThingWithComps old, int ticks)
        {
            var me = Current.Game.GetComponent<GameComponent_StudioSummonedWeapons>(); if (me == null) return;
            me.list.Add(new Entry { pawn = p, weapon = w, old = old, until = ticks > 0 ? Find.TickManager.TicksGame + ticks : -1 });
        }
        public override void GameComponentTick()
        {
            if (list.Count == 0 || Find.TickManager.TicksGame % 60 != 21) return;
            int now = Find.TickManager.TicksGame;
            for (int i = list.Count - 1; i >= 0; i--)
            {
                var e = list[i];
                if (e.weapon == null || e.weapon.Destroyed) { list.RemoveAt(i); continue; }
                bool held = e.pawn != null && !e.pawn.Dead && e.pawn.equipment?.Primary == e.weapon;
                if (held && (e.until < 0 || now < e.until)) continue;
                // the time is up, or it left the hands: it vanishes, the old weapon comes back
                var map = e.weapon.MapHeld; var at = e.weapon.PositionHeld;
                if (e.pawn?.equipment?.Primary == e.weapon) e.pawn.equipment.Remove(e.weapon);
                if (map != null) FleckMaker.Static(at, map, FleckDefOf.PsycastSkipInnerExit, 0.7f);
                e.weapon.Destroy(DestroyMode.Vanish);
                if (e.pawn != null && !e.pawn.Dead && e.old != null && e.pawn.inventory.innerContainer.Contains(e.old) && e.pawn.equipment.Primary == null)
                {
                    e.pawn.inventory.innerContainer.Remove(e.old);
                    e.pawn.equipment.AddEquipment(e.old);
                }
                list.RemoveAt(i);
                if (Prefs.DevMode && SelfTest.On) StudioStandTest.weaponsGone++;
            }
        }
        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_Collections.Look(ref list, "studioSummonedWeapons", LookMode.Deep);
            if (list == null) list = new List<Entry>();
            if (Scribe.mode == LoadSaveMode.PostLoadInit) list.RemoveAll(e => e == null || e.weapon == null);
        }
    }

    /// <summary>Rule action: any hit effect (what a projectile can do), done to the target.</summary>
    public class Action_HitEffect : EventAction
    {
        public List<StudioHitEffect> effects = new List<StudioHitEffect>();
        public StudioHitEffect effect;          // one effect (the Studio's rule editor writes this one)
        public override void Do(EventContext c, Thing t)
        {
            var map = Runner.MapOf(t, c); var cell = Runner.CellOf(t, c);
            if (map == null || !cell.IsValid) return;
            var from = c.Source != null && c.Source.SpawnedOrAnyParentSpawned ? c.Source.DrawPos : cell.ToVector3Shifted();
            if (effect != null) StudioHits.Try(effect, t, cell, map, c.Source, null, -1f, from);
            foreach (var e in effects) if (e != null) StudioHits.Try(e, t, cell, map, c.Source, null, -1f, from);
        }
    }
}
