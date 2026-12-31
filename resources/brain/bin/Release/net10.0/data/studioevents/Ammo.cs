// Studio Events: AMMUNITION (plan 6, D3; makerammo.js). Guns have a magazine, spend rounds, and are reloaded with what the person carries.
//  - StudioAmmoDef: the families of ammunition (light, heavy, shells, arrows, cells…), which guns use each (by name, or guessed from what the gun is),
//    how many rounds a magazine holds and how long it takes to change it.
//  - an ammunition is an item with CompProperties_StudioAmmo: its family and what is different when it is fired (more damage, goes through armour, burns,
//    several pellets, a projectile of its own…). A gun takes any of its family; the player chooses which on its button.
//  - the player decides in the mod options: every gun, only the guns of this mod, or no ammunition at all (nothing is lost by changing it).
//  - people fetch their rounds when they have nothing better to do, and reload by themselves; enemies come with some, and fight hand to hand when they run out.
//  - not touched: turrets, mechanoids, grenades, single use weapons, and the guns of other mods that fire in their own way.
// No Combat Extended needed, and no Harmony: the guns of the game get their comp and their way of firing when the game starts.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using RimWorld;
using RimWorld.Planet;
using UnityEngine;
using Verse;
using Verse.AI;
using Verse.Sound;

namespace __NS__
{
    public enum GunLook { None, Bow, Shotgun, Light, Heavy, Explosive, Energy }

    public class StudioAmmoFamily
    {
        public string id = "light"; [MustTranslate] public string label;
        public List<ThingDef> guns = new List<ThingDef>();   // these use it for sure
        public List<GunLook> looks = new List<GunLook>();    // and the guns that look like this
        public int magazine = 0;                             // 0 = by what the gun is
        public float reload = 0f;                            // seconds; 0 = by what the gun is
    }

    public class StudioAmmoDef : Def
    {
        public List<StudioAmmoFamily> families = new List<StudioAmmoFamily>();
        public string setting;                 // the option of the player: 0 = off, 1 = only the guns of this mod, 2 = every gun. Without it: every
        public int magazines = 3;              // how many they carry, until the player says another number
        public bool enemiesRunOut = true; public IntRange enemyMagazines = new IntRange(2, 4);
        public ThingDef Any(string family) => StudioAmmo.Of(family).FirstOrDefault();
    }

    public class CompProperties_StudioAmmo : CompProperties
    {
        public string family = "light"; public float common = 1f;      // how often enemies come with it
        public List<StatModifier> factors;                             // stats of the gun while it is loaded with it (damage, armour, range, warmup…)
        public ThingDef projectile;                                    // another projectile
        public DamageDef damageDef; public List<ExtraDamage> extra;    // another kind of damage, and damage on top
        public int pellets = 1;                                        // how many leave with each shot
        public bool traders = true; public IntRange stock = new IntRange(100, 400);
        public CompProperties_StudioAmmo() { compClass = typeof(CompStudioAmmo); }
    }

    public class CompStudioAmmo : ThingComp
    {
        public CompProperties_StudioAmmo Props => (CompProperties_StudioAmmo)props;
        public override string CompInspectStringExtra() => StudioSay.T("Ammunition: ", "Munición: ") + StudioAmmo.Family(Props.family)?.label;
        public override IEnumerable<StatDrawEntry> SpecialDisplayStats()
        {
            int n = 5000; StatDrawEntry E(string a, string b, string d) => new StatDrawEntry(StatCategoryDefOf.Weapon_Ranged, a, b, d, n--);
            yield return E(StudioSay.T("For", "Para"), StudioAmmo.Family(Props.family)?.label ?? "-", StudioSay.T("The guns that can fire it: ", "Las armas que la disparan: ") + StudioAmmo.Guns.Where(g => g.Value.family == Props.family).Select(g => g.Key.label).Take(40).ToCommaList());
            foreach (var f in Props.factors ?? new List<StatModifier>()) yield return E(f.stat.LabelCap, "x" + f.value.ToStringPercent(), f.stat.description ?? "");
            if (Props.damageDef != null) yield return E(StudioSay.T("Kind of damage", "Tipo de daño"), Props.damageDef.LabelCap, ""); if (Props.pellets > 1) yield return E(StudioSay.T("Pellets", "Perdigones"), Props.pellets.ToString(), "");
            foreach (var x in Props.extra ?? new List<ExtraDamage>()) yield return E(StudioSay.T("And also", "Y además"), x.amount.ToString("0.#") + " " + x.def.label, "");
        }
        // right click: take some for the gun in hand
        public override IEnumerable<FloatMenuOption> CompFloatMenuOptions(Pawn p)
        {
            var g = StudioAmmo.Gun(p); if (g == null || !g.Uses || g.Props.family != Props.family || !parent.Spawned) yield break; int n = Mathf.Min(parent.stackCount, Mathf.Max(g.Room(p, parent.def), g.Props.magazine));
            if (!p.CanReserveAndReach(parent, PathEndMode.ClosestTouch, Danger.Deadly, 10)) yield break;
            yield return new FloatMenuOption(StudioSay.T("Take ", "Coger ") + n + " " + parent.def.label + StudioSay.T(" for the ", " para: ") + g.parent.def.label, () => { g.wanted = parent.def; var j = JobMaker.MakeJob(JobDefOf.TakeCountToInventory, parent); j.count = n; p.jobs.TryTakeOrderedJob(j, JobTag.Misc); });
        }
    }

    /// <summary>On a gun. Put it on yours for its own numbers; the others get it when the game starts.</summary>
    public class CompProperties_StudioGun : CompProperties
    {
        public string family = "light"; public int magazine = 0; public float reload = 0f;   // 0 = by what the gun is
        [NoTranslate] public bool own = true;                                                 // a gun of this mod
        public CompProperties_StudioGun() { compClass = typeof(CompStudioGun); }
    }

    public class CompStudioGun : ThingComp
    {
        public int loaded = -1; public ThingDef kind, wanted; public int carry = -1; public bool given;
        public CompProperties_StudioGun Props => (CompProperties_StudioGun)props;
        public Pawn Holder => (parent.ParentHolder as Pawn_EquipmentTracker)?.pawn;
        /// <summary>It spends rounds now: the option is on for it, and a person has it.</summary>
        public bool Uses => StudioAmmo.On(Props) && Holder is Pawn p && p.RaceProps.Humanlike;
        public CompProperties_StudioAmmo Round => StudioAmmo.On(Props) && loaded > 0 ? kind?.GetCompProperties<CompProperties_StudioAmmo>() : null;
        public int Want => (carry >= 0 ? carry : StudioAmmo.Def.magazines) * Props.magazine;
        public override void PostPostMake() { base.PostPostMake(); Full(); }
        void Full() { loaded = Props.magazine; if (kind == null) kind = StudioAmmo.Of(Props.family).FirstOrDefault(); }
        public override void PostExposeData()
        {
            base.PostExposeData(); Scribe_Values.Look(ref loaded, "studioRounds", -1); Scribe_Defs.Look(ref kind, "studioRound"); Scribe_Defs.Look(ref wanted, "studioWanted"); Scribe_Values.Look(ref carry, "studioCarry", -1); Scribe_Values.Look(ref given, "studioGiven");
            if (Scribe.mode == LoadSaveMode.PostLoadInit && (loaded < 0 || kind == null)) Full();   // a game from before the mod
        }
        public override float GetStatFactor(StatDef s) { var f = Round?.factors; if (f != null) for (int i = 0; i < f.Count; i++) if (f[i].stat == s) return f[i].value; return 1f; }
        public override void GetStatsExplanation(StatDef s, StringBuilder sb, string pad = "") { float f = GetStatFactor(s); if (f != 1f) sb.AppendLine(pad + kind.LabelCap + ": x" + f.ToStringPercent()); }
        public override IEnumerable<StatDrawEntry> SpecialDisplayStats()
        {
            if (!StudioAmmo.On(Props)) yield break;
            yield return new StatDrawEntry(StatCategoryDefOf.Weapon_Ranged, StudioSay.T("Magazine", "Cargador"), Props.magazine + " (" + StudioAmmo.Family(Props.family)?.label + ")", StudioSay.T("How many rounds it holds. It can fire: ", "Cuántas balas caben. Dispara: ") + StudioAmmo.Of(Props.family).Select(d => d.label).ToCommaList(), 5391);
            yield return new StatDrawEntry(StatCategoryDefOf.Weapon_Ranged, StudioSay.T("Reload time", "Tiempo de recarga"), Props.reload.ToString("0.#") + " s", StudioSay.T("How long it takes to change the magazine.", "Lo que se tarda en cambiar el cargador."), 5390);
        }
        public override string CompInspectStringExtra() => StudioAmmo.On(Props) ? StudioSay.T("Loaded: ", "Cargada: ") + loaded + " / " + Props.magazine + (loaded > 0 && kind != null ? " " + kind.label : "") : null;

        // ---- what the person carries
        public static int Count(Pawn p, ThingDef d) { int n = 0; foreach (var t in p.inventory.innerContainer) if (t.def == d) n += t.stackCount; return n; }
        public int Carried(Pawn p) => p?.inventory == null ? 0 : StudioAmmo.Of(Props.family).Sum(d => Count(p, d));
        public int Room(Pawn p, ThingDef d) => Mathf.Max(0, Want - (wanted == null ? Carried(p) : Count(p, d)));
        /// <summary>What would go in now: the kind the player wants, or whatever there is of its family (first what it already has).</summary>
        public Thing Next(Pawn p)
        {
            var l = p.inventory.innerContainer.Where(t => t.def.GetCompProperties<CompProperties_StudioAmmo>()?.family == Props.family).ToList();
            return l.FirstOrDefault(t => t.def == wanted) ?? l.FirstOrDefault(t => t.def == kind) ?? l.FirstOrDefault();
        }
        public bool Wrong(Pawn p) => wanted != null && kind != wanted && Count(p, wanted) > 0;
        public bool CanReload(Pawn p) => p.inventory != null && (loaded < Props.magazine || Wrong(p)) && Next(p) is Thing t && (loaded <= 0 || t.def == kind || Wrong(p));
        public void Reload(Pawn p)
        {
            if (!CanReload(p)) return; var t = Next(p); if (t.def != kind && loaded > 0) { Give(p, kind, loaded); loaded = 0; }
            kind = t.def; int need = Props.magazine - loaded; while (need > 0 && p.inventory.innerContainer.FirstOrDefault(x => x.def == kind) is Thing s) { int n = Mathf.Min(need, s.stackCount); s.SplitOff(n).Destroy(); loaded += n; need -= n; }
            StudioPeople.Tell(p, Trigger.Reloaded, parent);
        }
        public static void Give(Pawn p, ThingDef d, int n) { while (n > 0 && d != null) { var t = ThingMaker.MakeThing(d); t.stackCount = Mathf.Min(n, d.stackLimit); n -= t.stackCount; if (!p.inventory.innerContainer.TryAdd(t)) t.Destroy(); } }
        /// <summary>One shot less.</summary>
        public void Spend(Pawn p) { loaded--; if (loaded <= 0) { loaded = 0; StudioPeople.Tell(p, Trigger.MagazineEmpty, parent); if (Next(p) == null) StudioPeople.Tell(p, Trigger.OutOfAmmo, parent); } }
        /// <summary>Whoever comes from outside brings some, and so do the people of the start of the game.</summary>
        public void Bring(Pawn p)
        {
            if (given || p.inventory == null) return; given = true; if (p.Faction == Faction.OfPlayer && Find.TickManager.TicksGame > 2500) return;
            var k = StudioAmmo.Of(Props.family); if (k.Count == 0) return; if (p.Faction != Faction.OfPlayer) kind = k.RandomElementByWeight(d => Mathf.Max(0.0001f, d.GetCompProperties<CompProperties_StudioAmmo>().common)); Give(p, kind, Props.magazine * (p.Faction == Faction.OfPlayer ? StudioAmmo.Def.magazines : StudioAmmo.Def.enemyMagazines.RandomInRange));
        }

        // ---- its button (shown by CompStudioShooter)
        public Gizmo Button(Pawn p) => new Command_Action
        {
            defaultLabel = loaded + " / " + Props.magazine + "  (" + Carried(p) + ")", icon = (loaded > 0 || wanted == null ? kind : wanted)?.uiIcon ?? BaseContent.BadTex, groupable = false,
            defaultDesc = StudioSay.T("Rounds in the gun, and how many more they carry. Click: choose the ammunition, how much to carry, or reload now.", "Balas en el arma, y cuántas más lleva encima. Clic: elegir la munición, cuánta llevar, o recargar ya."),
            action = () =>
            {
                var l = new List<FloatMenuOption>(); if (CanReload(p)) l.Add(new FloatMenuOption(StudioSay.T("Reload now", "Recargar ya"), () => StudioAmmo.Start(p, this)));
                l.Add(new FloatMenuOption((wanted == null ? "✓ " : "") + StudioSay.T("Use whatever there is", "Usar lo que haya"), () => wanted = null));
                foreach (var d in StudioAmmo.Of(Props.family)) { var e = d; l.Add(new FloatMenuOption((wanted == e ? "✓ " : "") + StudioSay.T("Use ", "Usar ") + e.label + " (" + Count(p, e) + " + " + (p.MapHeld?.resourceCounter.GetCount(e) ?? 0) + StudioSay.T(" stored)", " guardadas)"), () => { wanted = e; if (Wrong(p) && !p.InMentalState) StudioAmmo.Start(p, this); })); }
                for (int i = 0; i <= 6; i++) { int n = i; l.Add(new FloatMenuOption((Want == n * Props.magazine ? "✓ " : "") + StudioSay.T("Carry ", "Llevar ") + n * Props.magazine + (n == 1 ? StudioSay.T(" (1 magazine)", " (1 cargador)") : " (" + n + StudioSay.T(" magazines)", " cargadores)")), () => carry = n)); }
                Find.WindowStack.Add(new FloatMenu(l));
            }
        };
    }

    /// <summary>On every person (added when the game starts): reloads when the gun is empty, and shows its button.</summary>
    public class CompStudioShooter : ThingComp
    {
        Pawn P => (Pawn)parent;
        public override void PostSpawnSetup(bool again) { base.PostSpawnSetup(again); if (!again) Bring(); }
        void Bring() { var g = StudioAmmo.Gun(P); if (g != null && g.Uses) g.Bring(P); }
        public override void CompTickInterval(int delta)
        {
            if (!parent.IsHashIntervalTick(30, delta) || !parent.Spawned || P.Downed || P.Dead) return; var g = StudioAmmo.Gun(P); if (g == null || !g.Uses || g.loaded > 0) return;
            if (!g.given) g.Bring(P); if (!StudioAmmo.Def.enemiesRunOut && P.Faction != Faction.OfPlayer && g.Carried(P) == 0) CompStudioGun.Give(P, g.kind, g.Props.magazine);
            if (P.jobs?.curJob == null || P.CurJobDef == StudioAmmo.ReloadJob || !P.Awake() || P.stances.stunner.Stunned || P.InMentalState && !P.MentalStateDef.IsAggro || !g.CanReload(P)) return; if (P.Drafted || P.mindState.enemyTarget != null || P.Faction != Faction.OfPlayer) StudioAmmo.Start(P, g);
        }
        public override IEnumerable<Gizmo> CompGetGizmosExtra() { if (P.Faction != Faction.OfPlayer) yield break; var g = StudioAmmo.Gun(P); if (g != null && g.Uses) yield return g.Button(P); }
    }

    /// <summary>The game's way of shooting, that spends rounds and fires what is loaded. (Rolled guns have their own, Verb_StudioShoot in Rolled.cs: it asks the same.)</summary>
    public class Verb_StudioAmmo : Verb_Shoot
    {
        public override bool Available() => base.Available() && ShotHook.Can(this);
        public override ThingDef Projectile => ShotHook.Fires(this) ?? base.Projectile;
        protected override bool TryCastShot() => ShotHook.Cast(this, base.TryCastShot);
    }

    public class JobDriver_StudioReload : JobDriver
    {
        public override bool TryMakePreToilReservations(bool errorOnFailed) => true;
        protected override IEnumerable<Toil> MakeNewToils()
        {
            var g = StudioAmmo.Gun(pawn); this.FailOn(() => StudioAmmo.Gun(pawn) != g || g == null);
            var w = Toils_General.Wait(Mathf.Max(10, Mathf.RoundToInt((g?.Props.reload ?? 1f) * 60f))); w.WithProgressBarToilDelay(TargetIndex.A, true); yield return w;
            yield return Toils_General.Do(() => { g.Reload(pawn); if (pawn.Spawned) DefDatabase<SoundDef>.GetNamedSilentFail("Standard_Reload")?.PlayOneShot(new TargetInfo(pawn.Position, pawn.Map)); });
        }
    }

    /// <summary>In quiet times: fill the magazine, and fetch rounds until they carry what they should.</summary>
    public class JobGiver_StudioAmmo : ThinkNode_JobGiver
    {
        static readonly Dictionary<int, int> next = new Dictionary<int, int>();
        protected override Job TryGiveJob(Pawn p)
        {
            var g = StudioAmmo.Gun(p); if (g == null || p.Drafted || p.Faction != Faction.OfPlayer || p.WorkTagIsDisabled(WorkTags.Violent) || !g.Uses || p.inventory.UnloadEverything || !p.health.capacities.CapableOf(PawnCapacityDefOf.Manipulation)) return null;
            if (g.CanReload(p)) return StudioAmmo.Job(p); int now = Find.TickManager.TicksGame; if (next.TryGetValue(p.thingIDNumber, out int at) && now < at && at < now + 5000 || p.needs?.food?.CurCategory >= HungerCategory.UrgentlyHungry) return null; next[p.thingIDNumber] = now + 900;
            if (g.Want <= 0 || g.wanted == null && g.Carried(p) > g.Want / 2 || g.wanted != null && CompStudioGun.Count(p, g.wanted) > g.Want / 2) return null;
            foreach (var d in g.wanted != null ? new List<ThingDef> { g.wanted } : StudioAmmo.Of(g.Props.family).OrderBy(d => d == g.kind ? 0 : 1).ToList())
            {
                var t = GenClosest.ClosestThingReachable(p.Position, p.Map, ThingRequest.ForDef(d), PathEndMode.ClosestTouch, TraverseParms.For(p), 9999f, x => !x.IsForbidden(p) && p.CanReserve(x, 10)); if (t == null) continue;
                int n = Mathf.Min(t.stackCount, g.Room(p, d), MassUtility.CountToPickUpUntilOverEncumbered(p, t)); if (n <= 0) continue; var j = JobMaker.MakeJob(JobDefOf.TakeCountToInventory, t); j.count = n; next[p.thingIDNumber] = now + 60; return j;
            }
            return null;
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioAmmo
    {
        public static StudioAmmoDef Def; public static JobDef ReloadJob; public static readonly Dictionary<ThingDef, CompProperties_StudioGun> Guns = new Dictionary<ThingDef, CompProperties_StudioGun>(); static readonly Dictionary<string, List<ThingDef>> kinds = new Dictionary<string, List<ThingDef>>(); static readonly List<ThingDef> none = new List<ThingDef>();
        public static List<ThingDef> Of(string family) => family != null && kinds.TryGetValue(family, out var l) ? l : none;
        public static StudioAmmoFamily Family(string id) => Def?.families.FirstOrDefault(f => f.id == id);
        public static bool On(CompProperties_StudioGun g) { if (Def == null || g == null || g.magazine <= 0 || Of(g.family).Count == 0) return false; float v = Def.setting.NullOrEmpty() ? 2f : StudioSettings.Get(Def.setting); return v > 1.5f || v > 0.5f && g.own; }
        public static CompStudioGun Gun(Pawn p) => p?.equipment?.Primary?.GetComp<CompStudioGun>();
        public static Job Job(Pawn p) => JobMaker.MakeJob(ReloadJob, p);
        public static void Start(Pawn p, CompStudioGun g) { if (!p.Spawned || ReloadJob == null || !g.CanReload(p)) return; var j = Job(p); if (p.CurJobDef == ReloadJob) return; p.jobs.StartJob(j, JobCondition.InterruptForced, null, true); }

        static StudioAmmo()
        {
            Def = DefDatabase<StudioAmmoDef>.AllDefsListForReading.FirstOrDefault(); if (Def == null) return;
            foreach (var o in DefDatabase<StudioAmmoDef>.AllDefsListForReading.Where(o => o != Def)) Def.families.AddRange(o.families.Where(f => Family(f.id) == null));   // two are one
            StudioWhen.Rounds = (p, d) => { var g = Gun(p); return g == null || !g.Uses ? -1 : d == null || g.kind == d ? g.loaded : 0; };
            ShotHook.can = v => !(v.CasterIsPawn && Of(v) is CompStudioGun g && g.Uses && g.loaded <= 0); ShotHook.fires = v => v.CasterIsPawn ? Of(v)?.Round?.projectile : null; ShotHook.cast = Shot;
            ReloadJob = DefDatabase<JobDef>.AllDefsListForReading.FirstOrDefault(j => j.driverClass == typeof(JobDriver_StudioReload));
            foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading) if (d.GetCompProperties<CompProperties_StudioAmmo>() is CompProperties_StudioAmmo a) { if (!kinds.TryGetValue(a.family, out var l)) kinds[a.family] = l = new List<ThingDef>(); l.Add(d); }
            foreach (var l in kinds.Values) l.SortByDescending(d => d.GetCompProperties<CompProperties_StudioAmmo>().common);
            foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading)
            {
                if (!d.IsRangedWeapon || d.Verbs.NullOrEmpty() || !d.HasComp(typeof(CompEquippable)) && !d.comps.Any(c => typeof(CompEquippable).IsAssignableFrom(c.compClass))) continue; var v = d.Verbs.FirstOrDefault(x => x.isPrimary) ?? d.Verbs[0]; bool rolled = v.verbClass != null && v.verbClass.Name == "Verb_StudioShoot" && v.verbClass.Assembly == typeof(StudioAmmo).Assembly; if (v.verbClass != typeof(Verb_Shoot) && !rolled || v.defaultProjectile?.projectile == null) continue;
                var g = d.GetCompProperties<CompProperties_StudioGun>(); var look = Look(d, v);
                if (g == null) { if (d.weaponTags != null && d.weaponTags.Contains("TurretGun") || d.destroyOnDrop) continue; var f = Def.families.FirstOrDefault(x => x.guns.Contains(d)) ?? Def.families.FirstOrDefault(x => x.looks.Contains(look)); if (f == null) continue; g = new CompProperties_StudioGun { family = f.id, magazine = f.magazine, reload = f.reload, own = d.modContentPack != null && d.modContentPack == Def.modContentPack }; d.comps.Add(g); }
                if (g.magazine <= 0) g.magazine = Size(look, v); if (g.reload <= 0f) g.reload = Time(look); if (!rolled) v.verbClass = typeof(Verb_StudioAmmo); Guns[d] = g;
            }
            foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading) if (d.category == ThingCategory.Pawn && d.race != null && d.race.Humanlike && d.comps != null && !d.comps.Any(c => c.compClass == typeof(CompStudioShooter))) d.comps.Add(new CompProperties { compClass = typeof(CompStudioShooter) });
            // whoever sells guns sells their ammunition
            var sold = kinds.Values.SelectMany(l => l).Where(d => d.GetCompProperties<CompProperties_StudioAmmo>().traders).ToList(); var gun = DefDatabase<ThingDef>.GetNamedSilentFail("Gun_Revolver") ?? Guns.Keys.FirstOrDefault();
            if (sold.Count > 0 && gun != null) foreach (var k in DefDatabase<TraderKindDef>.AllDefsListForReading) if (k.stockGenerators != null && k.stockGenerators.Any(s => Sells(s, gun))) { var s = new StockGenerator_StudioAmmo { ammo = sold }; k.stockGenerators.Add(s); s.ResolveReferences(k); }
        }
        static CompStudioGun Of(Verb v) => v.EquipmentSource?.GetComp<CompStudioGun>();
        static bool Shot(Verb v, Func<bool> shoot)
        {
            var g = v.CasterIsPawn ? Of(v) : null; if (g == null || !g.Uses) return shoot(); var r = g.Round; if (r == null) return shoot(); var map = v.caster.Map; var p = v.CasterPawn;
            if (!shoot()) return false; Change(map, p, r); for (int i = 1; i < r.pellets; i++) if (shoot()) Change(map, p, r); g.Spend(p); return true;
        }
        // the projectile that has just left gets what its ammunition adds
        static void Change(Map map, Pawn by, CompProperties_StudioAmmo r)
        {
            if (r.damageDef == null && r.extra.NullOrEmpty()) return; var l = map.listerThings.ThingsInGroup(ThingRequestGroup.Projectile);
            for (int i = l.Count - 1; i >= 0; i--) if (l[i] is Projectile p && p.Launcher == by) { if (r.damageDef != null) p.damageDefOverride = r.damageDef; if (!r.extra.NullOrEmpty()) { p.extraDamages = p.extraDamages == null ? new List<ExtraDamage>() : p.extraDamages.ToList(); p.extraDamages.AddRange(r.extra); } return; }
        }
        static bool Sells(StockGenerator g, ThingDef d) { if (g.GetType().Name.StartsWith("StockGenerator_Buy")) return false; try { return g.HandlesThingDef(d); } catch (Exception) { return false; } }
        /// <summary>What a gun looks like it needs, from how it is made and what it fires.</summary>
        public static GunLook Look(ThingDef d, VerbProperties v)
        {
            var p = v.defaultProjectile.projectile; string n = (d.defName + " " + d.label + " " + v.defaultProjectile.defName).ToLowerInvariant(); bool Has(params string[] w) => w.Any(n.Contains);
            if (d.techLevel <= TechLevel.Medieval || Has("bow", "arrow", "pila")) return Has("musket", "flintlock", "arquebus") ? GunLook.Light : GunLook.Bow; if (p.explosionRadius > 0f || Has("launcher", "rocket", "grenade")) return GunLook.Explosive;
            if (d.techLevel >= TechLevel.Spacer && Has("charge", "beam", "laser", "plasma", "energy", "bioferrite", "hellcat") || p.damageDef?.armorCategory == null || p.damageDef.armorCategory.defName == "Heat") return GunLook.Energy; if (Has("shotgun", "pump", "scatter")) return GunLook.Shotgun;
            int dmg = 0; try { dmg = p.GetDamageAmount(d, null); } catch (Exception) { } return dmg >= 16 || v.range >= 36f || v.burstShotCount >= 6 ? GunLook.Heavy : GunLook.Light;
        }
        static int Size(GunLook l, VerbProperties v) { int b = Mathf.Max(1, v.burstShotCount); switch (l) { case GunLook.Bow: return b > 1 ? b * 4 : 10; case GunLook.Shotgun: return Mathf.Max(6, b * 3); case GunLook.Explosive: return Mathf.Max(3, b); case GunLook.Energy: return b * 10; case GunLook.Heavy: return b >= 10 ? b * 6 : b > 1 ? b * 8 : 8; default: return b > 1 ? b * 10 : 10; } }
        static float Time(GunLook l) { switch (l) { case GunLook.Bow: return 1.5f; case GunLook.Shotgun: return 4f; case GunLook.Explosive: return 5f; case GunLook.Heavy: return 4f; case GunLook.Energy: return 2.5f; default: return 2.5f; } }
    }

    public class StockGenerator_StudioAmmo : StockGenerator
    {
        public List<ThingDef> ammo;
        public override IEnumerable<Thing> GenerateThings(PlanetTile forTile, Faction faction = null) { foreach (var d in ammo.InRandomOrder().Take(6)) { int n = d.GetCompProperties<CompProperties_StudioAmmo>().stock.RandomInRange; foreach (var t in StockGeneratorUtility.TryMakeForStock(d, n, faction)) yield return t; } }
        public override bool HandlesThingDef(ThingDef d) => ammo.Contains(d);
    }

    /// <summary>Action: rounds into (or out of) the gun in the hands of somebody. amount -1000 empties it, 1000 fills it.</summary>
    public class Action_Rounds : EventAction
    {
        public int amount = 1000;
        public override void Do(EventContext c, Thing t) { if (StudioAmmo.Gun(t as Pawn) is CompStudioGun g && g.Uses) g.loaded = Mathf.Clamp(g.loaded + amount, 0, g.Props.magazine); }
    }
}
