// Studio Events: a patch that joins what two mods wrote twice. When two mods add the same field to the same thing (both add <comps>, say), the game
// keeps only the last one, without a word (if the thing has a parent, it joins them by itself). This puts them together, whatever the load order is.
//   <Operation Class="RMS_X.PatchOperationStudioJoin"><xpath>Defs/ThingDef[defName="Wall"]</xpath><field>comps</field></Operation>
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System.Linq;
using System.Xml;
using Verse;

namespace __NS__
{
    public class PatchOperationStudioJoin : PatchOperationPathed
    {
        private string field;

        protected override bool ApplyWorker(XmlDocument xml)
        {
            bool any = false;
            foreach (XmlNode n in xml.SelectNodes(xpath).Cast<XmlNode>().ToArray())
            {
                any = true;
                XmlElement[] all = n.ChildNodes.OfType<XmlElement>().Where(c => c.Name == field).ToArray();
                for (int i = 1; i < all.Length; i++) { Into(all[0], all[i]); n.RemoveChild(all[i]); }
            }
            return any;      // nothing written twice is fine too: then there is nothing to do
        }

        // lists: every item, but the identical ones once. Fields: joined one by one. A plain value: the last one, as the game does.
        static void Into(XmlElement to, XmlElement from)
        {
            XmlElement[] kids = from.ChildNodes.OfType<XmlElement>().ToArray();
            if (kids.Length == 0) { to.InnerXml = from.InnerXml; return; }
            foreach (XmlElement k in kids)
            {
                XmlElement same = to.ChildNodes.OfType<XmlElement>().FirstOrDefault(x => x.Name == k.Name && (k.Name != "li" || x.OuterXml == k.OuterXml));
                if (same == null) to.AppendChild(k); else if (k.Name != "li") Into(same, k);
            }
        }
    }

    // ---- the real-game self test: what the game really has after the patches (tests/ui/real_compat.js) ----
    [StaticConstructorOnStartup]
    public static class StudioJoinTest
    {
        static StudioJoinTest()
        {
            if (!SelfTest.On) return;
            RimWorld.ThoughtDef th = DefDatabase<RimWorld.ThoughtDef>.GetNamedSilentFail("AteLavishMeal");
            if (th != null) Log.Message("[Studio Events] self test: join: AteLavishMeal stack " + th.stackLimit + "; traits " + (th.nullifyingTraits == null ? "" : string.Join(",", th.nullifyingTraits.Select(x => x.defName).ToArray())));
            foreach (string n in new[] { "Table2x2c", "Table2x4c", "Table3x3c", "FT_Gem", "MeleeWeapon_Club", "FA_Wants" })
            {
                ThingDef d = DefDatabase<ThingDef>.GetNamedSilentFail(n);
                Log.Message("[Studio Events] self test: join: " + n + " " + (d == null ? "is not there" : d.label + "; fill " + d.fillPercent + "; hp " + Stat(d, "MaxHitPoints") + "; beauty " + Stat(d, "Beauty") + "; comps " + string.Join(",", d.comps.Select(c => c.GetType().Name).ToArray()) + "; costs " + (d.costList == null ? "" : string.Join(",", d.costList.Select(c => c.thingDef == null ? "NULL" : c.thingDef.defName).ToArray()))));
            }
        }
        static string Stat(ThingDef d, string s) { RimWorld.StatModifier m = d.statBases == null ? null : d.statBases.FirstOrDefault(x => x.stat != null && x.stat.defName == s); return m == null ? "none" : m.value.ToString(System.Globalization.CultureInfo.InvariantCulture); }
    }
}
