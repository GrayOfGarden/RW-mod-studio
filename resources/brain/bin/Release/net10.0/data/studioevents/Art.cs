// Studio Events: BEAUTY BY QUALITY, and WHAT HANGS ON A WALL (at the end).
// In the game every thing with a quality uses the same table (awful x-0.1, normal x1, legendary x8). A thing that carries
// ModExtension_StudioArt has a table of its own: seven numbers, from awful to legendary, that multiply its beauty.
// How: a stat part right behind the game's quality part takes back what that one did and puts the thing's own number.
// No Harmony. Compiled with the other Studio Events files (namespace __NS__). MIT.
using System.Collections.Generic;
using RimWorld;
using Verse;

namespace __NS__
{
    /// <summary>On anything with a quality: how its beauty changes with it (7 numbers: awful, poor, normal, good, excellent, masterwork, legendary).</summary>
    public class ModExtension_StudioArt : DefModExtension
    {
        public List<float> beauty = new List<float>();
        public float Of(QualityCategory q) { int i = (int)q; return beauty != null && i >= 0 && i < beauty.Count ? beauty[i] : 1f; }
        public override IEnumerable<string> ConfigErrors()
        {
            foreach (var e in base.ConfigErrors()) yield return e;
            if (beauty == null || beauty.Count != 7) yield return "ModExtension_StudioArt needs 7 numbers in <beauty>, from awful to legendary";
        }
    }

    public class StatPart_StudioArt : StatPart
    {
        public StatPart quality;      // the game's own part, the one before this
        // what the game's part did to a beauty of 1 (it leaves a beauty of 0 or less alone)
        float Usual(StatRequest req) { float one = 1f; quality?.TransformValue(req, ref one); return one; }
        static bool Mine(StatRequest req, out ModExtension_StudioArt x, out QualityCategory q)
        {
            q = QualityCategory.Normal; x = null; if (!req.HasThing) return false;
            x = req.Thing.def.GetModExtension<ModExtension_StudioArt>(); return x != null && req.Thing.TryGetQuality(out q);
        }
        public override void TransformValue(StatRequest req, ref float val)
        {
            if (!Mine(req, out var x, out var q)) return;
            float usual = Usual(req); if (usual == 0f) return;
            // a value the game's part did not touch is one that was 0 or less before it: a thing that is ugly on purpose
            float before = val / usual; if (before <= 0f) return;
            val = before * x.Of(q);
        }
        public override string ExplanationPart(StatRequest req) => Mine(req, out var x, out var q) ? StudioSay.T("This work, instead of the usual for its quality", "Esta obra, en vez de lo normal para su calidad") + ": x" + x.Of(q).ToStringPercent() : null;
    }

    /// <summary>Paintings, tapestries, reliefs...: like the game's wall lamps, but as wide as they are. EVERY cell needs its piece of wall,
    /// and nothing else may hang there on that wall.</summary>
    public class PlaceWorker_StudioWallArt : PlaceWorker
    {
        public override AcceptanceReport AllowsPlacing(BuildableDef def, IntVec3 loc, Rot4 rot, Map map, Thing thingToIgnore = null, Thing thing = null)
        {
            foreach (var c in GenAdj.OccupiedRect(loc, rot, def.Size))
            {
                if (!c.InBounds(map)) return false;
                foreach (var t in c.GetThingList(map))
                {
                    if (t == thingToIgnore || t == thing || !(GenConstruct.BuiltDefOf(t.def) is ThingDef d) || d.building == null) continue;
                    if (d.Fillage == FillCategory.Full) return false;
                    if (d.building.isAttachment && t.Rotation == rot) return "SomethingPlacedOnThisWall".Translate();
                }
                var w = c + rot.FacingCell; if (!w.InBounds(map)) return false;
                bool wall = false, other = false;
                foreach (var t in w.GetThingList(map))
                {
                    if (!(GenConstruct.BuiltDefOf(t.def) is ThingDef d) || d.building == null) continue;
                    if (!d.building.supportsWallAttachments) other = true; else if (d.Fillage == FillCategory.Full) wall = true;
                }
                if (!wall) return (other ? "CannotSupportAttachment" : "MustPlaceOnWall").Translate();
            }
            return true;
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioArtStartup
    {
        static StudioArtStartup()
        {
            if (!DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.HasModExtension<ModExtension_StudioArt>())) return;
            foreach (var stat in new[] { StatDefOf.Beauty, DefDatabase<StatDef>.GetNamedSilentFail("BeautyOutdoors") })
            {
                if (stat?.parts == null) continue;
                int i = stat.parts.FindIndex(p => p is StatPart_Quality); if (i < 0) continue;
                stat.parts.Insert(i + 1, new StatPart_StudioArt { parentStat = stat, quality = stat.parts[i] });
            }
        }
    }
}
