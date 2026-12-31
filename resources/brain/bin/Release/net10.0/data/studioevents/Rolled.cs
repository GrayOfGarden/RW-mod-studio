// Studio Events, part 28: ROLLED ITEMS - each one made is different (the "magic random gun").
// CompProperties_StudioRoll on a weapon, apparel or any item. The first time it exists it rolls, from pools (Pools.cs):
//   - its LOOK: the picture of another thing (any gun of the game and of every mod, or a list you choose), or its own;
//   - its PALETTE: a colour (or two) from a pool of palettes, mixed with the picture by "tint strength";
//   - its SIZE: drawn bigger or smaller (a range);
//   - its NAME: words from pools joined ("Vorpal" + "Whisper");
//   - STAT POINTS by its QUALITY (awful 5 ... good 15 ... masterwork 30-34 ... legendary 40-48, all editable), shared out at
//     random between the stats you list, under conditions: each stat has a weight (how often it gets a point), the most
//     points it can take, what one step costs, what one step gives, and when it can get points at all (only guns that
//     shoot bursts, only long guns, only melee...). Stats: damage, range, rest between shots, aiming time, bullets per
//     shot, time between bullets, accuracy, bullet speed, armour piercing, melee damage, melee speed, value, any stat of
//     the item, any stat of whoever holds or wears it, and "one more bullet effect";
//   - its BULLET: effects from a pool (what the projectile does: any hit effect) and flight words (pierce, homing, instant,
//     fullRange, throughWalls, split:N); the bullet takes the gun's colour.
// The look needs the item's thingClass ThingWithComps_StudioRolled (Apparel_StudioRolled for apparel: on the ground; worn
// apparel keeps its own picture and takes the colour). Range, bullets per shot and the time between them need the verb
// class Verb_StudioShoot; bullet effects and speed need the projectile class Projectile_Studio. The rest are the game's
// stats (each explained in the item's info). Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    public enum RollStat { Damage, Range, Cooldown, Warmup, Burst, BurstSpeed, Accuracy, BulletSpeed, ArmorPen, MeleeDamage, MeleeSpeed, Value, Stat, WielderStat, BulletEffect }
    public enum RollNeeds { Always, Ranged, Melee, BurstGun, SingleShot, LongRange, ShortRange, Apparel }

    public class StudioRollStat
    {
        public RollStat what = RollStat.Damage;
        public StatDef stat;                 // Stat / WielderStat: which
        public float perPoint = 0.05f;       // what one step gives (0.05 = +5 %; bullets: 0.5 = half a bullet; Stat: added)
        public float weight = 1f;            // how often it gets a point
        public int max = 99;                 // the most steps it can take
        public int min = 0;                  // steps it always gets
        public int cost = 1;                 // points one step costs
        public RollNeeds needs = RollNeeds.Always;
        public float needsValue = 25f;       // LongRange / ShortRange: the range that counts as long
        [MustTranslate] public string label;
    }
    public class StudioQualityPoints { public QualityCategory quality = QualityCategory.Normal; public IntRange points = new IntRange(10, 10); }

    public class CompProperties_StudioRoll : CompProperties
    {
        public StudioPool look;              // things whose picture it borrows (empty: its own)
        public float keepOwnLook = 0f;       // the chance it keeps its own picture
        public StudioPool palette;           // colours / palettes
        public float tintStrength = 0.65f;   // 0 = the picture as it is, 1 = all the colour
        public FloatRange size = new FloatRange(1f, 1f);
        public List<StudioPool> nameParts = new List<StudioPool>();
        public bool nameOnly = false;        // the name replaces the label (else "Name, label")
        public List<StudioQualityPoints> pointsByQuality = new List<StudioQualityPoints>();
        public IntRange points = new IntRange(10, 10);   // without quality
        public float valuePerPoint = 0.02f;  // each point raises its value this much (0.02 = 2 %)
        public List<StudioRollStat> stats = new List<StudioRollStat>();
        public StudioPool bullet;            // bullet effects and flight words
        public IntRange bulletEffects = new IntRange(1, 1);
        public bool tintBullet = true;
        public CompProperties_StudioRoll() { compClass = typeof(CompStudioRoll); }
        public int PointsFor(QualityCategory? q)
        {
            if (q.HasValue && pointsByQuality != null && pointsByQuality.Count > 0)
            {
                var hit = pointsByQuality.FirstOrDefault(x => x.quality == q.Value);
                if (hit != null) return hit.points.RandomInRange;
                // a quality not listed: the closest listed one below it
                var below = pointsByQuality.Where(x => x.quality <= q.Value).OrderByDescending(x => x.quality).FirstOrDefault() ?? pointsByQuality.OrderBy(x => x.quality).First();
                return below.points.RandomInRange;
            }
            return points.RandomInRange;
        }
    }

    public class CompStudioRoll : ThingComp
    {
        public CompProperties_StudioRoll Props => (CompProperties_StudioRoll)props;
        bool rolled, pointsDone;
        ThingDef look; Color color = Color.white, colorTwo = Color.white; bool hasColor; float size = 1f; string name;
        List<int> steps = new List<int>(); int total; QualityCategory rolledAt;
        List<int> bulletIdx = new List<int>();
        [Unsaved] public List<string> extraWords;   // the self test adds flight words (homing, split) to one gun
        [Unsaved] Graphic graphic; [Unsaved] Graphic graphicFrom; [Unsaved] ModExtension_StudioProjectile bulletX; [Unsaved] ModExtension_StudioProjectile bulletFrom;

        public Color Color { get { Ensure(); return color; } }
        public bool TintBullet { get { Ensure(); return hasColor && Props.tintBullet; } }
        public int Total { get { Ensure(); return total; } }
        public ThingDef Look { get { Ensure(); return look; } }
        public string RolledName { get { Ensure(); return name; } }
        QualityCategory? Quality => parent.TryGetComp<CompQuality>()?.Quality;

        /// <summary>Rolls the look the first time; the points again whenever its quality changed (crafting sets the
        /// quality just after the item is made).</summary>
        public void Ensure()
        {
            if (!rolled) { rolled = true; RollLook(); }
            var q = Quality ?? QualityCategory.Normal;
            if (!pointsDone || q != rolledAt) { pointsDone = true; rolledAt = q; RollPoints(); }
        }
        public void Reroll() { rolled = false; pointsDone = false; graphic = null; bulletX = null; Ensure(); }

        void RollLook()
        {
            var P = Props;
            look = null;
            if (P.look != null && !P.look.Empty && !Rand.Chance(P.keepOwnLook))
                for (int i = 0; i < 6 && look == null; i++) { var d = P.look.RollOne()?.def as ThingDef; if (d?.graphicData != null && d != parent.def) look = d; }
            hasColor = false;
            var pal = P.palette != null && !P.palette.Empty ? P.palette.RollOne() : null;
            if (pal != null && pal.hasColor)
            {
                hasColor = true;
                color = Color.Lerp(Color.white, pal.color, Mathf.Clamp01(P.tintStrength)); color.a = 1f;
                colorTwo = pal.palette != null && pal.palette.Count > 1 ? pal.palette[1] : color;
            }
            size = P.size.RandomInRange;
            var words = new List<string>();
            foreach (var np in P.nameParts ?? new List<StudioPool>()) { var w = np?.RollOne(); if (w != null) words.Add(w.Label); }
            name = words.Count > 0 ? string.Join(" ", words) : null;
            bulletIdx.Clear();
            if (P.bullet != null && !P.bullet.Empty)
                foreach (var b in P.bullet.Roll(P.bulletEffects.RandomInRange)) if (b.index >= 0) bulletIdx.Add(b.index);
            graphic = null; bulletX = null;
        }

        bool Allowed(StudioRollStat s)
        {
            var d = parent.def; var v = d.Verbs?.FirstOrDefault(x => !x.IsMeleeAttack);
            bool ranged = d.IsRangedWeapon && v != null;
            switch (s.what)
            {
                case RollStat.Range: case RollStat.Burst: case RollStat.BurstSpeed: case RollStat.BulletSpeed: case RollStat.Accuracy: case RollStat.Warmup: case RollStat.Cooldown: case RollStat.Damage: case RollStat.ArmorPen: case RollStat.BulletEffect:
                    if (!ranged) return false; break;
                case RollStat.MeleeDamage: case RollStat.MeleeSpeed:
                    if (d.tools == null || d.tools.Count == 0) return false; break;
            }
            switch (s.needs)
            {
                case RollNeeds.Ranged: return ranged;
                case RollNeeds.Melee: return d.IsMeleeWeapon;
                case RollNeeds.BurstGun: return ranged && v.burstShotCount > 1;
                case RollNeeds.SingleShot: return ranged && v.burstShotCount <= 1;
                case RollNeeds.LongRange: return ranged && v.range >= s.needsValue;
                case RollNeeds.ShortRange: return ranged && v.range < s.needsValue;
                case RollNeeds.Apparel: return d.IsApparel;
            }
            return true;
        }
        void RollPoints()
        {
            var P = Props;
            total = Mathf.Max(0, P.PointsFor(Quality));
            steps = P.stats.Select(s => Allowed(s) ? Mathf.Max(0, s.min) : 0).ToList();
            int left = total - P.stats.Select((s, i) => steps[i] * Mathf.Max(1, s.cost)).Sum();
            for (int guard = 0; left > 0 && guard < 1000; guard++)
            {
                var open = Enumerable.Range(0, P.stats.Count).Where(i => { var s = P.stats[i]; return s.weight > 0f && Allowed(s) && steps[i] < s.max && Mathf.Max(1, s.cost) <= left; }).ToList();
                if (open.Count == 0) break;
                int k = open.RandomElementByWeight(i => P.stats[i].weight);
                steps[k]++; left -= Mathf.Max(1, P.stats[k].cost);
            }
            bulletX = null;
            if (Prefs.DevMode && SelfTest.On) StudioPoolTest.Rolled(this);
        }

        /// <summary>What its points give to one stat (the sum of every line of that kind).</summary>
        public float Bonus(RollStat what, StatDef stat = null)
        {
            Ensure();
            float b = 0f;
            for (int i = 0; i < Props.stats.Count && i < steps.Count; i++)
            {
                var s = Props.stats[i];
                if (s.what != what) continue;
                if ((what == RollStat.Stat || what == RollStat.WielderStat) && s.stat != stat) continue;
                b += steps[i] * s.perPoint;
            }
            return b;
        }
        public int Steps(RollStat what) { Ensure(); int n = 0; for (int i = 0; i < Props.stats.Count && i < steps.Count; i++) if (Props.stats[i].what == what) n += steps[i]; return n; }

        // ---- the picture ----
        public Graphic GraphicFor(Graphic own)
        {
            Ensure();
            var src = look?.graphic ?? own;
            // things on the ground often wear the game's "randomly rotated" wrapper, which can't be copied or recoloured: its inner picture
            if (src is Graphic_RandomRotated) src = src.ExtractInnerGraphicFor(parent);
            if (graphic != null && graphicFrom == src) return graphic;
            graphicFrom = src;
            if (src == null) return own;
            var g = src;
            try
            {
                if (!Mathf.Approximately(size, 1f)) g = g.GetCopy(src.drawSize * size, null);
                if (hasColor) g = g.GetColoredVersion(src.Shader == ShaderDatabase.CutoutComplex ? ShaderDatabase.CutoutComplex : ShaderDatabase.Cutout, color, colorTwo);
            }
            catch (Exception e) { Log.WarningOnce("[Studio Events] rolled look of " + parent.def.defName + ": " + e.Message, parent.def.shortHash ^ 0x55); g = src; }
            return graphic = g;
        }
        public override Color? ForceColor() { Ensure(); return hasColor ? color : (Color?)null; }

        // ---- the bullet ----
        public ModExtension_StudioProjectile BulletFor(ModExtension_StudioProjectile baseX)
        {
            Ensure();
            if (bulletX != null && bulletFrom == baseX) return bulletX;
            var c = baseX.Copy(); bulletFrom = baseX;
            c.speedFactor *= 1f + Bonus(RollStat.BulletSpeed);
            var P = Props;
            var idx = new List<int>(bulletIdx);
            // "one more bullet effect" points: extra rolls from the bullet pool
            int more = Mathf.FloorToInt(Bonus(RollStat.BulletEffect) + 0.001f);
            if (more > 0 && P.bullet != null && !P.bullet.Empty)
            {
                var rng = new System.Random(parent.thingIDNumber * 31 + total);
                for (int i = 0; i < more; i++) idx.Add(rng.Next(P.bullet.Entries.Count));
            }
            if (extraWords != null) foreach (var w in extraWords) Word(c, w);
            foreach (var i in idx)
            {
                if (P.bullet == null || i < 0 || i >= P.bullet.Entries.Count) continue;
                var e = P.bullet.Entries[i];
                if (e.effect != null) c.effects.Add(e.effect);
                Word(c, e.text);
            }
            return bulletX = c;
        }
        static void Word(ModExtension_StudioProjectile c, string w)
        {
            if (w.NullOrEmpty()) return;
            var parts = w.Trim().ToLowerInvariant().Split(':');
            switch (parts[0])
            {
                case "pierce": c.pierce = true; if (parts.Length > 1 && int.TryParse(parts[1], out var m)) c.maxHits = m; break;
                case "homing": c.homing = true; break;
                case "instant": c.instant = true; break;
                case "fullrange": c.fullRange = true; break;
                case "throughwalls": c.throughWalls = true; c.pierce = true; break;
                case "split": c.splitCount = parts.Length > 1 && int.TryParse(parts[1], out var n) ? n : 3; break;
                case "fast": c.speedFactor *= 1.5f; break;
                case "slow": c.speedFactor *= 0.5f; break;
            }
        }

        // ---- what the player reads ----
        public override string TransformLabel(string label)
        {
            Ensure();
            if (name.NullOrEmpty()) return label;
            return Props.nameOnly ? name : name + ", " + label;
        }
        public List<string> Lines()
        {
            Ensure();
            var P = Props; var l = new List<string>();
            l.Add("Points: " + total + (Quality.HasValue ? " (" + Quality.Value.GetLabel() + ")" : ""));
            for (int i = 0; i < P.stats.Count && i < steps.Count; i++)
            {
                if (steps[i] <= 0) continue;
                var s = P.stats[i];
                l.Add("  " + Label(s) + ": " + Effect(s, steps[i] * s.perPoint) + " (" + steps[i] * Mathf.Max(1, s.cost) + " pt)");
            }
            if (look != null) l.Add("Looks like: " + look.LabelCap);
            if (!Mathf.Approximately(size, 1f)) l.Add("Size: x" + size.ToString("0.00"));
            foreach (var i in bulletIdx) if (P.bullet != null && i >= 0 && i < P.bullet.Entries.Count) l.Add("Bullet: " + P.bullet.Entries[i].Describe());
            return l;
        }
        static string Label(StudioRollStat s) => !s.label.NullOrEmpty() ? s.label : s.stat != null ? s.stat.label : s.what.ToString();
        static string Effect(StudioRollStat s, float b)
        {
            switch (s.what)
            {
                case RollStat.Burst: return "+" + Mathf.FloorToInt(b + 0.001f) + " bullets";
                case RollStat.BulletEffect: return "+" + Mathf.FloorToInt(b + 0.001f) + " effects";
                case RollStat.Cooldown: case RollStat.Warmup: case RollStat.MeleeSpeed: case RollStat.BurstSpeed: return "-" + b.ToStringPercent();
                case RollStat.Stat: case RollStat.WielderStat: return (b >= 0 ? "+" : "") + b.ToString("0.##");
                default: return "+" + b.ToStringPercent();
            }
        }
        public override string GetDescriptionPart() => string.Join("\n", Lines());
        public override string CompInspectStringExtra() { var l = Lines(); return l.Count > 4 ? string.Join("\n", l.Take(4)) + "\n…" : string.Join("\n", l); }
        public override void PostExposeData()
        {
            base.PostExposeData();
            Scribe_Values.Look(ref rolled, "studioRolled"); Scribe_Values.Look(ref pointsDone, "studioPointsDone");
            Scribe_Defs.Look(ref look, "studioLook");
            Scribe_Values.Look(ref color, "studioColor", Color.white); Scribe_Values.Look(ref colorTwo, "studioColorTwo", Color.white); Scribe_Values.Look(ref hasColor, "studioHasColor");
            Scribe_Values.Look(ref size, "studioSize", 1f); Scribe_Values.Look(ref name, "studioName");
            Scribe_Collections.Look(ref steps, "studioSteps", LookMode.Value); Scribe_Values.Look(ref total, "studioTotal"); Scribe_Values.Look(ref rolledAt, "studioRolledAt");
            Scribe_Collections.Look(ref bulletIdx, "studioBullet", LookMode.Value);
            if (steps == null) steps = new List<int>();
            if (bulletIdx == null) bulletIdx = new List<int>();
        }
    }

    /// <summary>A weapon or item whose picture is rolled.</summary>
    public class ThingWithComps_StudioRolled : ThingWithComps
    {
        CompStudioRoll roll; bool looked;
        CompStudioRoll R { get { if (!looked) { looked = true; roll = GetComp<CompStudioRoll>(); } return roll; } }
        public override Graphic Graphic => R != null ? R.GraphicFor(base.Graphic) : base.Graphic;
    }
    /// <summary>Apparel whose picture on the ground is rolled (worn, it keeps its own picture and takes the colour).</summary>
    public class Apparel_StudioRolled : Apparel
    {
        CompStudioRoll roll; bool looked;
        CompStudioRoll R { get { if (!looked) { looked = true; roll = GetComp<CompStudioRoll>(); } return roll; } }
        public override Graphic Graphic => R != null ? R.GraphicFor(base.Graphic) : base.Graphic;
    }

    /// <summary>A shot whose range, bullets per shot and time between them follow the gun's rolled points.</summary>
    public class Verb_StudioShoot : Verb_Shoot
    {
        static readonly FieldInfo BurstF = typeof(Verb).GetField("cachedBurstShotCount", BindingFlags.Instance | BindingFlags.NonPublic);
        static readonly FieldInfo BetweenF = typeof(Verb).GetField("cachedTicksBetweenBurstShots", BindingFlags.Instance | BindingFlags.NonPublic);
        CompStudioRoll Roll => EquipmentSource?.TryGetComp<CompStudioRoll>();
        public override bool Available() => base.Available() && ShotHook.Can(this);
        public override ThingDef Projectile => ShotHook.Fires(this) ?? base.Projectile;
        protected override bool TryCastShot() => ShotHook.Cast(this, base.TryCastShot);
        public override float EffectiveRange { get { var r = Roll; return base.EffectiveRange * (1f + (r?.Bonus(RollStat.Range) ?? 0f)); } }
        public override bool TryStartCastOn(LocalTargetInfo castTarg, LocalTargetInfo destTarg, bool surpriseAttack = false, bool canHitNonTargetPawns = true, bool preventFriendlyFire = false, bool nonInterruptingSelfCast = false)
        {
            Fix();
            return base.TryStartCastOn(castTarg, destTarg, surpriseAttack, canHitNonTargetPawns, preventFriendlyFire, nonInterruptingSelfCast);
        }
        public void Fix()
        {
            var r = Roll; if (r == null) return;
            int n = Mathf.Max(1, verbProps.burstShotCount + Mathf.FloorToInt(r.Bonus(RollStat.Burst) + 0.001f));
            int tb = verbProps.ticksBetweenBurstShots;
            if (n > 1 && tb <= 0) tb = 8;   // a single-shot gun that rolled a burst: a short pause between bullets
            tb = Mathf.Max(1, Mathf.RoundToInt(tb * Mathf.Max(0.2f, 1f - r.Bonus(RollStat.BurstSpeed))));
            BurstF?.SetValue(this, (int?)n);
            BetweenF?.SetValue(this, (int?)tb);
        }
    }

    /// <summary>A stat of the item changed by its rolled points (explained in the item's info).</summary>
    public class StatPart_StudioRoll : StatPart
    {
        public RollStat what;
        public override void TransformValue(StatRequest req, ref float val)
        {
            var r = req.Thing?.TryGetComp<CompStudioRoll>(); if (r == null) return;
            float b = r.Bonus(what, parentStat);
            switch (what)
            {
                case RollStat.Cooldown: case RollStat.Warmup: case RollStat.MeleeSpeed: val *= Mathf.Max(0.1f, 1f - b); break;
                case RollStat.Accuracy: val = Mathf.Min(1f, val + b); break;
                case RollStat.Stat: val += b; break;
                case RollStat.Value: val *= (1f + b) * (1f + r.Total * r.Props.valuePerPoint); break;
                default: val *= 1f + b; break;
            }
        }
        public override string ExplanationPart(StatRequest req)
        {
            var r = req.Thing?.TryGetComp<CompStudioRoll>(); if (r == null) return null;
            float b = r.Bonus(what, parentStat);
            if (what == RollStat.Value) return "Rolled points (" + r.Total + "): x" + ((1f + b) * (1f + r.Total * r.Props.valuePerPoint)).ToStringPercent();
            if (Mathf.Approximately(b, 0f)) return null;
            return "Rolled points: " + (what == RollStat.Stat || what == RollStat.Accuracy ? (b >= 0 ? "+" : "") + b.ToString("0.###") : (what == RollStat.Cooldown || what == RollStat.Warmup || what == RollStat.MeleeSpeed ? "-" : "+") + b.ToStringPercent());
        }
    }
    /// <summary>A stat of whoever holds or wears a rolled item.</summary>
    public class StatPart_StudioRollWielder : StatPart
    {
        IEnumerable<CompStudioRoll> Rolls(Pawn p)
        {
            if (p.equipment?.Primary?.TryGetComp<CompStudioRoll>() is CompStudioRoll a) yield return a;
            if (p.apparel != null) foreach (var ap in p.apparel.WornApparel) if (ap.TryGetComp<CompStudioRoll>() is CompStudioRoll b) yield return b;
        }
        public override void TransformValue(StatRequest req, ref float val)
        {
            if (!(req.Thing is Pawn p)) return;
            foreach (var r in Rolls(p)) val += r.Bonus(RollStat.WielderStat, parentStat);
        }
        public override string ExplanationPart(StatRequest req)
        {
            if (!(req.Thing is Pawn p)) return null;
            var l = Rolls(p).Select(r => (r, b: r.Bonus(RollStat.WielderStat, parentStat))).Where(x => !Mathf.Approximately(x.b, 0f)).Select(x => x.r.parent.LabelShortCap + ": " + (x.b >= 0 ? "+" : "") + x.b.ToString("0.##")).ToList();
            return l.Count == 0 ? null : string.Join("\n", l);
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioRollStartup
    {
        static void Add(StatDef s, StatPart part) { if (s == null) return; if (s.parts == null) s.parts = new List<StatPart>(); part.parentStat = s; s.parts.Add(part); }
        static StudioRollStartup()
        {
            var props = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.comps != null).SelectMany(d => d.comps.OfType<CompProperties_StudioRoll>()).ToList();
            if (props.Count == 0) return;
            var whats = new HashSet<RollStat>(props.SelectMany(p => p.stats.Select(s => s.what))) { RollStat.Value };
            foreach (var w in whats)
            {
                switch (w)
                {
                    case RollStat.Damage: Add(StatDefOf.RangedWeapon_DamageMultiplier, new StatPart_StudioRoll { what = w }); break;
                    case RollStat.ArmorPen: Add(StatDefOf.RangedWeapon_ArmorPenetrationMultiplier, new StatPart_StudioRoll { what = w }); break;
                    case RollStat.Cooldown: Add(StatDefOf.RangedWeapon_Cooldown, new StatPart_StudioRoll { what = w }); break;
                    case RollStat.Warmup: Add(StatDefOf.RangedWeapon_WarmupMultiplier, new StatPart_StudioRoll { what = w }); break;
                    case RollStat.MeleeDamage: Add(StatDefOf.MeleeWeapon_DamageMultiplier, new StatPart_StudioRoll { what = w }); break;
                    case RollStat.MeleeSpeed: Add(StatDefOf.MeleeWeapon_CooldownMultiplier, new StatPart_StudioRoll { what = w }); break;
                    case RollStat.Value: Add(StatDefOf.MarketValue, new StatPart_StudioRoll { what = w }); break;
                    case RollStat.Accuracy:
                        foreach (var s in new[] { StatDefOf.AccuracyTouch, StatDefOf.AccuracyShort, StatDefOf.AccuracyMedium, StatDefOf.AccuracyLong }) Add(s, new StatPart_StudioRoll { what = w });
                        break;
                }
            }
            foreach (var s in props.SelectMany(p => p.stats).Where(x => x.what == RollStat.Stat && x.stat != null).Select(x => x.stat).Distinct()) Add(s, new StatPart_StudioRoll { what = RollStat.Stat });
            foreach (var s in props.SelectMany(p => p.stats).Where(x => x.what == RollStat.WielderStat && x.stat != null).Select(x => x.stat).Distinct()) Add(s, new StatPart_StudioRollWielder());
            if (Prefs.DevMode) Log.Message("[Studio Events] rolled items: " + props.Count + " kinds, stats " + string.Join(", ", whats));
        }
    }
}
