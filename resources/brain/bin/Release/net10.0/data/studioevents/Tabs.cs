// Studio Events, part 8: your own main tabs (the buttons at the bottom of the screen, like Animals or Wildlife) and units.
//  - MainTabWindow_Studio: a tab that lists anything (your robots or other things, colonists, animals, mechs, prisoners,
//    guests, wild animals, enemies) with columns (health, a stat, fuel, power, a need, a hediff, mode, quality), a mode menu
//    per row and buttons. A button fires the row's rules "When a button of its tab is pressed" (Studio Events), so any action
//    can be used.
//  - MainTabWindow_StudioPawns: a tab with the game's own pawn table columns (PawnTableDef) and your filter.
//  - CompStudioUnit: a "unit" that is not a pawn (a robot, a drone, a turret, a totem…): modes, buttons on the map (gizmos)
//    and, if it can move, "Send to…" (it travels cell by cell). Rules can check its mode (rule field "mode").
// The MainButtonDef carries a ModExtension_StudioTab. Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.Sound;

namespace __NS__
{
    public enum TabShows { Things, Colonists, ColonyAnimals, ColonyMechs, Prisoners, Slaves, Guests, WildAnimals, Enemies, Animals }
    public enum TabColumnKind { Health, Stat, Fuel, Power, Need, Hediff, Mode, Quality, Where, Value }

    public class TabColumn
    {
        public TabColumnKind kind = TabColumnKind.Health;
        [MustTranslate] public string label;
        public StatDef stat; public NeedDef need; public HediffDef hediff;
        public StudioValuesDef values; public string key;   // kind Value: which inherited value (shown as %)
        public float width = 100f;
    }

    public class ModExtension_StudioTab : DefModExtension
    {
        public TabShows shows = TabShows.Things;
        public List<ThingDef> things;                // Things: what is listed; pawns: only these races (empty = all)
        public List<PawnKindDef> kinds;              // pawns: only these kinds
        public HediffDef needsHediff;                // pawns: only those with this hediff
        public PawnTableDef table;                   // MainTabWindow_StudioPawns: the game's columns
        public List<TabColumn> columns = new List<TabColumn>();
        public List<string> buttons = new List<string>();   // buttons on every row (besides the unit's own)
        public bool allMaps = false;
        public float width = 820f, height = 520f;
        [MustTranslate] public string emptyText;
    }

    public static class StudioTabs
    {
        public static ModExtension_StudioTab X(MainButtonDef d) => d?.GetModExtension<ModExtension_StudioTab>() ?? new ModExtension_StudioTab();
        public static IEnumerable<Map> Maps(ModExtension_StudioTab x) => x.allMaps ? Find.Maps : (Find.CurrentMap != null ? new[] { Find.CurrentMap } : Enumerable.Empty<Map>());
        public static IEnumerable<Thing> Rows(ModExtension_StudioTab x)
        {
            foreach (var map in Maps(x))
            {
                if (x.shows == TabShows.Things)
                {
                    if (x.things == null) continue;
                    foreach (var d in x.things) foreach (var t in map.listerThings.ThingsOfDef(d)) yield return t;
                    continue;
                }
                IEnumerable<Pawn> ps;
                switch (x.shows)
                {
                    case TabShows.Colonists: ps = map.mapPawns.FreeColonists; break;
                    case TabShows.ColonyAnimals: ps = map.mapPawns.SpawnedColonyAnimals; break;
                    case TabShows.ColonyMechs: ps = map.mapPawns.SpawnedColonyMechs; break;
                    case TabShows.Prisoners: ps = map.mapPawns.PrisonersOfColonySpawned; break;
                    case TabShows.Slaves: ps = map.mapPawns.SlavesOfColonySpawned; break;
                    case TabShows.Guests: ps = map.mapPawns.AllPawnsSpawned.Where(p => p.GuestStatus == GuestStatus.Guest && !p.IsPrisoner); break;
                    case TabShows.WildAnimals: ps = map.mapPawns.AllPawnsSpawned.Where(p => p.Faction == null && p.RaceProps.Animal); break;
                    case TabShows.Animals: ps = map.mapPawns.AllPawnsSpawned.Where(p => p.RaceProps.Animal && !p.Dead); break;
                    default: ps = map.mapPawns.AllPawnsSpawned.Where(p => p.HostileTo(Faction.OfPlayer) && !p.Dead); break;
                }
                foreach (var p in ps)
                {
                    if (x.things != null && x.things.Count > 0 && !x.things.Contains(p.def)) continue;
                    if (x.kinds != null && x.kinds.Count > 0 && !x.kinds.Contains(p.kindDef)) continue;
                    if (x.needsHediff != null && p.health.hediffSet.GetFirstHediffOfDef(x.needsHediff) == null) continue;
                    yield return p;
                }
            }
        }
        /// <summary>A button of a tab (or of a unit) was pressed for this thing: its rules "When a button of its tab is pressed" run.</summary>
        public static void Press(Thing t, string button)
        {
            if (t == null) return;
            if (Prefs.DevMode) Log.Message("[Studio Events] button \"" + button + "\" pressed for " + t.LabelShort);
            t.TryGetComp<CompEvents>()?.FireButton(button);
        }
        // the number behind a column, for sorting (NaN: not a number)
        public static float ColumnNumber(Thing t, TabColumn c)
        {
            var p = t as Pawn;
            switch (c.kind)
            {
                case TabColumnKind.Health: return p != null ? p.health.summaryHealth.SummaryHealthPercent : t.def.useHitPoints ? (float)t.HitPoints / t.MaxHitPoints : float.NaN;
                case TabColumnKind.Stat: return c.stat == null ? float.NaN : t.GetStatValue(c.stat);
                case TabColumnKind.Fuel: { var f = t.TryGetComp<CompRefuelable>(); return f == null ? float.NaN : f.FuelPercentOfMax; }
                case TabColumnKind.Need: { var n = c.need == null ? null : p?.needs?.TryGetNeed(c.need); return n == null ? float.NaN : n.CurLevelPercentage; }
                case TabColumnKind.Hediff: { var h = c.hediff == null ? null : p?.health.hediffSet.GetFirstHediffOfDef(c.hediff); return h == null ? float.NaN : h.Severity; }
                case TabColumnKind.Value: { var v = c.values == null ? null : CompStudioValues.Get(t, c.values, c.key); return v ?? float.NaN; }
                case TabColumnKind.Quality: return t.TryGetQuality(out var q) ? (float)q : float.NaN;
                default: return float.NaN;
            }
        }
        public static string ColumnText(Thing t, TabColumn c)
        {
            var p = t as Pawn;
            switch (c.kind)
            {
                case TabColumnKind.Health: return p != null ? p.health.summaryHealth.SummaryHealthPercent.ToStringPercent() : t.def.useHitPoints ? ((float)t.HitPoints / t.MaxHitPoints).ToStringPercent() : "-";
                case TabColumnKind.Stat: return c.stat == null ? "-" : c.stat.ValueToString(t.GetStatValue(c.stat));
                case TabColumnKind.Fuel: { var f = t.TryGetComp<CompRefuelable>(); return f == null ? "-" : f.FuelPercentOfMax.ToStringPercent(); }
                case TabColumnKind.Power: { var pw = t.TryGetComp<CompPowerTrader>(); return pw == null ? "-" : pw.PowerOn ? "On".Translate() : "Off".Translate(); }
                case TabColumnKind.Need: { var n = c.need == null ? null : p?.needs?.TryGetNeed(c.need); return n == null ? "-" : n.CurLevelPercentage.ToStringPercent(); }
                case TabColumnKind.Hediff: { var h = c.hediff == null ? null : p?.health.hediffSet.GetFirstHediffOfDef(c.hediff); return h == null ? "-" : h.Severity.ToString("0.##"); }
                case TabColumnKind.Mode: return t.TryGetComp<CompStudioUnit>()?.ModeLabel ?? "-";
                case TabColumnKind.Quality: return t.TryGetQuality(out var q) ? q.GetLabel() : "-";
                case TabColumnKind.Value: { var v = c.values == null ? null : CompStudioValues.Get(t, c.values, c.key); return v.HasValue ? v.Value.ToStringPercent() : "-"; }
                default: return t.Spawned ? t.Position.ToString() : "-";
            }
        }
    }

    /// <summary>A main tab that lists anything with columns, a mode menu and buttons per row.</summary>
    public class MainTabWindow_Studio : MainTabWindow
    {
        Vector2 scroll;
        int sortCol = -1; bool sortDesc = true;
        ModExtension_StudioTab X => StudioTabs.X(def);
        public override Vector2 RequestedTabSize => new Vector2(X.width, X.height);
        protected override float Margin => 8f;

        public override void DoWindowContents(Rect rect)
        {
            var x = X;
            var rows = StudioTabs.Rows(x).ToList();
            Text.Font = GameFont.Medium;
            Widgets.Label(new Rect(rect.x, rect.y, rect.width, 32f), def.LabelCap);
            Text.Font = GameFont.Small;
            float y = rect.y + 36f;
            // header
            float cx = rect.x + 34f + 180f;
            for (int ci = 0; ci < x.columns.Count; ci++)
            {
                var c = x.columns[ci]; var hr = new Rect(cx, y, c.width, 24f);
                Widgets.Label(hr, ((c.label ?? c.kind.ToString()) + (sortCol == ci ? (sortDesc ? " ▼" : " ▲") : "")).Truncate(c.width));
                Widgets.DrawHighlightIfMouseover(hr);
                if (Widgets.ButtonInvisible(hr)) { if (sortCol == ci) sortDesc = !sortDesc; else { sortCol = ci; sortDesc = true; } }
                cx += c.width;
            }
            // sorted by the clicked column (numbers by value, the rest by text)
            if (sortCol >= 0 && sortCol < x.columns.Count)
            {
                var sc = x.columns[sortCol];
                rows = rows.OrderBy(t => float.IsNaN(StudioTabs.ColumnNumber(t, sc)) ? 1 : 0).ThenBy(t => sortDesc ? -StudioTabs.ColumnNumber(t, sc) : StudioTabs.ColumnNumber(t, sc)).ThenBy(t => StudioTabs.ColumnText(t, sc)).ToList();
            }
            y += 26f;
            Widgets.DrawLineHorizontal(rect.x, y - 2f, rect.width);
            if (rows.Count == 0) { Widgets.Label(new Rect(rect.x, y + 4f, rect.width, 30f), string.IsNullOrEmpty(x.emptyText) ? "None".Translate().ToString() : x.emptyText); return; }
            var outer = new Rect(rect.x, y, rect.width, rect.yMax - y);
            var inner = new Rect(0f, 0f, outer.width - 16f, rows.Count * 32f);
            Widgets.BeginScrollView(outer, ref scroll, inner);
            float ry = 0f;
            for (int i = 0; i < rows.Count; i++)
            {
                var t = rows[i];
                var row = new Rect(0f, ry, inner.width, 30f);
                if (i % 2 == 1) Widgets.DrawLightHighlight(row);
                Widgets.ThingIcon(new Rect(2f, ry + 2f, 26f, 26f), t);
                var name = new Rect(34f, ry, 176f, 30f);
                Text.Anchor = TextAnchor.MiddleLeft;
                Widgets.Label(name, t.LabelShortCap.Truncate(176f));
                if (Widgets.ButtonInvisible(name)) CameraJumper.TryJumpAndSelect(t);
                Widgets.DrawHighlightIfMouseover(name);
                float colX = 34f + 180f;
                foreach (var c in x.columns)
                {
                    var cr = new Rect(colX, ry, c.width, 30f);
                    if (c.kind == TabColumnKind.Mode && t.TryGetComp<CompStudioUnit>() is CompStudioUnit u && u.Props.modes.Count > 0)
                    { if (Widgets.ButtonText(cr.ContractedBy(2f), u.ModeLabel)) Find.WindowStack.Add(new FloatMenu(u.ModeOptions().ToList())); }
                    else Widgets.Label(cr, StudioTabs.ColumnText(t, c));
                    colX += c.width;
                }
                // buttons: the tab's, then the unit's own
                var buttons = new List<string>(x.buttons ?? new List<string>());
                var unit = t.TryGetComp<CompStudioUnit>();
                if (unit != null) foreach (var b in unit.Props.buttons) if (!buttons.Contains(b)) buttons.Add(b);
                float bx = inner.width;
                for (int b = buttons.Count - 1; b >= 0; b--)
                {
                    float w = Mathf.Max(70f, Text.CalcSize(buttons[b]).x + 16f);
                    bx -= w + 4f;
                    if (bx < colX) break;
                    if (Widgets.ButtonText(new Rect(bx, ry + 3f, w, 24f), buttons[b])) { StudioTabs.Press(t, buttons[b]); SoundDefOf.Click.PlayOneShotOnCamera(); }
                }
                Text.Anchor = TextAnchor.UpperLeft;
                ry += 32f;
            }
            Widgets.EndScrollView();
        }
    }

    /// <summary>A main tab with the game's pawn table (its columns: any PawnColumnDef) and your filter.</summary>
    public class MainTabWindow_StudioPawns : MainTabWindow_PawnTable
    {
        ModExtension_StudioTab X => StudioTabs.X(def);
        protected override PawnTableDef PawnTableDef => X.table ?? DefDatabase<PawnTableDef>.GetNamed("Animals");
        protected override IEnumerable<Pawn> Pawns => StudioTabs.Rows(X).OfType<Pawn>();
    }

    // ---------------------------------------------------------------------------------------------------------
    // Units: things that are not pawns but can be ordered around
    // ---------------------------------------------------------------------------------------------------------

    public class CompProperties_StudioUnit : CompProperties
    {
        public List<string> modes = new List<string>();     // e.g. Guard, Patrol, Sleep (rules can check the mode)
        public List<string> buttons = new List<string>();   // e.g. Scan, Self-destruct (each fires its rules)
        public float cellsPerSecond = 0f;                   // > 0: "Send to…" moves it cell by cell
        public bool onlyPlayer = true;                      // only the player's units get the buttons on the map
        public string iconPath;                             // the picture of its buttons (empty: the unit's own)
        public CompProperties_StudioUnit() { compClass = typeof(CompStudioUnit); }
    }

    public class CompStudioUnit : ThingComp
    {
        public string mode;
        IntVec3 target = IntVec3.Invalid;
        int nextStep;
        public CompProperties_StudioUnit Props => (CompProperties_StudioUnit)props;
        public string ModeLabel => string.IsNullOrEmpty(mode) ? (Props.modes.FirstOrDefault() ?? "-") : mode;
        public bool Moving => target.IsValid;

        public override void PostSpawnSetup(bool respawningAfterLoad)
        {
            base.PostSpawnSetup(respawningAfterLoad);
            if (string.IsNullOrEmpty(mode) && Props.modes.Count > 0) mode = Props.modes[0];
        }
        public override void PostExposeData()
        {
            base.PostExposeData();
            Scribe_Values.Look(ref mode, "studioMode");
            Scribe_Values.Look(ref target, "studioTarget", IntVec3.Invalid);
        }
        public IEnumerable<FloatMenuOption> ModeOptions()
        {
            foreach (var m in Props.modes)
            {
                var mm = m;
                yield return new FloatMenuOption(mm, () => SetMode(mm));
            }
        }
        public void SetMode(string m)
        {
            if (mode == m) return;
            mode = m;
            if (Prefs.DevMode) Log.Message("[Studio Events] " + parent.LabelShort + " mode: " + m);
            StudioTabs.Press(parent, "mode:" + m);   // rules can react to a mode change too ("mode:Guard")
        }
        Texture2D Icon => !string.IsNullOrEmpty(Props.iconPath) ? ContentFinder<Texture2D>.Get(Props.iconPath, false) ?? BaseContent.BadTex : (parent.def.uiIcon ?? BaseContent.BadTex);

        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            foreach (var g in base.CompGetGizmosExtra()) yield return g;
            if (Props.onlyPlayer && parent.Faction != Faction.OfPlayer) yield break;
            if (Props.modes.Count > 0)
                yield return new Command_Action { defaultLabel = ModeLabel, defaultDesc = "Mode", icon = Icon, action = () => Find.WindowStack.Add(new FloatMenu(ModeOptions().ToList())) };
            foreach (var b in Props.buttons)
            {
                var bb = b;
                yield return new Command_Action { defaultLabel = bb, icon = Icon, action = () => StudioTabs.Press(parent, bb) };
            }
            if (Props.cellsPerSecond > 0f)
            {
                yield return new Command_Target
                {
                    defaultLabel = "Send to…", icon = Icon,
                    targetingParams = new TargetingParameters { canTargetLocations = true, canTargetPawns = false, canTargetBuildings = false },
                    action = (LocalTargetInfo t) => { target = t.Cell; nextStep = 0; }
                };
                if (Moving) yield return new Command_Action { defaultLabel = "Stop", icon = Icon, action = () => target = IntVec3.Invalid };
            }
        }

        public override void CompTick()
        {
            base.CompTick();
            if (!Moving || !parent.Spawned) return;
            if (--nextStep > 0) return;
            nextStep = Mathf.Max(1, Mathf.RoundToInt(60f / Mathf.Max(0.1f, Props.cellsPerSecond)));
            var map = parent.Map; var here = parent.Position;
            if (here == target) { target = IntVec3.Invalid; StudioTabs.Press(parent, "arrived"); return; }
            var d = target - here;
            var step = new IntVec3(Math.Sign(d.x), 0, Math.Sign(d.z));
            var next = here + step;
            // blocked: try the straight sides, else stop
            if (!Free(next, map)) { next = here + new IntVec3(step.x, 0, 0); if (step.x == 0 || !Free(next, map)) { next = here + new IntVec3(0, 0, step.z); if (step.z == 0 || !Free(next, map)) { target = IntVec3.Invalid; return; } } }
            var rot = parent.def.rotatable ? Rot4.FromIntVec3(next - here) : parent.Rotation;
            parent.DeSpawn(DestroyMode.Vanish);
            GenSpawn.Spawn(parent, next, map, rot, WipeMode.FullRefund);
        }
        bool Free(IntVec3 c, Map map) => c.InBounds(map) && c.Standable(map) && c.GetFirstBuilding(map) == null && !c.GetThingList(map).Any(t => t is Pawn);
    }

    // ---------------------------------------------------------------------------------------------------------
    // Tabs on the inspect pane of pawns, animals and things (like Health, Needs, Bio, or the tabs mods add)
    // ---------------------------------------------------------------------------------------------------------

    /// <summary>One extra tab on the inspect pane. Its buttons run the rules "When a button of its tab is pressed" kept on
    /// this def (ModExtension_Events), for the selected pawn or thing. tabClass = one of the ITab_Studio1..12 slots.</summary>
    public class StudioInspectTabDef : Def
    {
        public Type tabClass;                            // empty: a free ITab_Studio slot is given at start-up
        public bool allPeople, allAnimals, allMechs;     // who gets it (plus the things listed)
        public List<ThingDef> things = new List<ThingDef>();
        public bool onlyPlayer = false;                  // only colonists / the colony's animals and things
        public HediffDef needsHediff;                    // only those with this hediff
        [MustTranslate] public string text;              // a text at the top ({PAWN} = its name)
        public List<TabColumn> rows = new List<TabColumn>();
        public List<string> buttons = new List<string>();
        public float width = 420f, height = 460f;
        readonly Dictionary<int, RuleState> states = new Dictionary<int, RuleState>();

        public bool Gives(ThingDef d)
        {
            if (things != null && things.Contains(d)) return true;
            var r = d.race;
            if (r == null) return false;
            return allPeople && r.Humanlike || allAnimals && r.Animal || allMechs && r.IsMechanoid;
        }
        public bool ShowsFor(Thing t)
        {
            if (t == null || !Gives(t.def)) return false;
            if (onlyPlayer && t.Faction != Faction.OfPlayer) return false;
            if (needsHediff != null && !(t is Pawn p && p.health.hediffSet.GetFirstHediffOfDef(needsHediff) != null)) return false;
            return true;
        }
        public void Press(Thing t, string button)
        {
            if (Prefs.DevMode) Log.Message("[Studio Events] tab " + defName + ": button \"" + button + "\" for " + t.LabelShort);
            var x = GetModExtension<ModExtension_Events>();
            if (x == null) return;
            if (!states.TryGetValue(t.thingIDNumber, out var st)) states[t.thingIDNumber] = st = new RuleState();
            var p = t as Pawn;
            var c = new EventContext { self = t, holder = p, map = t.MapHeld, cell = t.PositionHeld, button = button };
            Runner.Fire(x.rules, st, Trigger.TabButton, c);
        }
    }

    public abstract class ITab_StudioBase : ITab
    {
        Vector2 scroll;
        StudioInspectTabDef def;
        StudioInspectTabDef Def => def ?? (def = DefDatabase<StudioInspectTabDef>.AllDefsListForReading.FirstOrDefault(d => d.tabClass == GetType()));
        protected ITab_StudioBase() { size = new Vector2(420f, 460f); labelKey = "Studio"; }
        public override bool IsVisible
        {
            get
            {
                var d = Def;
                if (d == null) return false;
                labelKey = d.LabelCap;
                return d.ShowsFor(SelThing);
            }
        }
        protected override void UpdateSize() { base.UpdateSize(); var d = Def; if (d != null) size = new Vector2(d.width, d.height); }
        protected override void FillTab()
        {
            var d = Def; var t = SelThing;
            if (d == null || t == null) return;
            var rect = new Rect(0f, 0f, size.x, size.y).ContractedBy(12f);
            Text.Font = GameFont.Medium;
            Widgets.Label(new Rect(rect.x, rect.y, rect.width - 30f, 30f), d.LabelCap);
            Text.Font = GameFont.Small;
            var view = new Rect(0f, 0f, rect.width - 16f, 40f + d.rows.Count * 26f + 40f * Mathf.CeilToInt(d.buttons.Count / 3f) + 200f);
            Widgets.BeginScrollView(new Rect(rect.x, rect.y + 34f, rect.width, rect.height - 34f), ref scroll, view);
            float y = 0f;
            if (!d.text.NullOrEmpty())
            {
                var txt = d.text.Replace("{PAWN}", t.LabelShort);
                float h = Text.CalcHeight(txt, view.width);
                Widgets.Label(new Rect(0f, y, view.width, h), txt);
                y += h + 8f;
            }
            foreach (var c in d.rows)
            {
                var r = new Rect(0f, y, view.width, 24f);
                Widgets.DrawHighlightIfMouseover(r);
                Widgets.Label(new Rect(0f, y, view.width * 0.55f, 24f), c.label ?? c.kind.ToString());
                if (c.kind == TabColumnKind.Mode && t.TryGetComp<CompStudioUnit>() is CompStudioUnit u && u.Props.modes.Count > 0)
                { if (Widgets.ButtonText(new Rect(view.width * 0.55f, y, view.width * 0.45f, 24f), u.ModeLabel)) Find.WindowStack.Add(new FloatMenu(u.ModeOptions().ToList())); }
                else Widgets.Label(new Rect(view.width * 0.55f, y, view.width * 0.45f, 24f), StudioTabs.ColumnText(t, c));
                y += 26f;
            }
            y += 8f;
            float bw = (view.width - 8f) / 3f;
            for (int i = 0; i < d.buttons.Count; i++)
            {
                var br = new Rect((i % 3) * (bw + 4f), y + (i / 3) * 36f, bw, 32f);
                if (Widgets.ButtonText(br, d.buttons[i])) { d.Press(t, d.buttons[i]); SoundDefOf.Click.PlayOneShotOnCamera(); }
            }
            Widgets.EndScrollView();
        }
    }
    // twelve slots: each StudioInspectTabDef uses its own class (the game keeps one tab object per class)
    public class ITab_Studio1 : ITab_StudioBase { } public class ITab_Studio2 : ITab_StudioBase { } public class ITab_Studio3 : ITab_StudioBase { }
    public class ITab_Studio4 : ITab_StudioBase { } public class ITab_Studio5 : ITab_StudioBase { } public class ITab_Studio6 : ITab_StudioBase { }
    public class ITab_Studio7 : ITab_StudioBase { } public class ITab_Studio8 : ITab_StudioBase { } public class ITab_Studio9 : ITab_StudioBase { }
    public class ITab_Studio10 : ITab_StudioBase { } public class ITab_Studio11 : ITab_StudioBase { } public class ITab_Studio12 : ITab_StudioBase { }

    /// <summary>At start-up: every StudioInspectTabDef puts its tab on the pawns, animals, mechs and things it is for.</summary>
    [StaticConstructorOnStartup]
    public static class StudioInspectTabsStartup
    {
        static StudioInspectTabsStartup()
        {
            int n = 0;
            // each tab without its own slot gets the next free one (12 per mod)
            var slots = new[] { typeof(ITab_Studio1), typeof(ITab_Studio2), typeof(ITab_Studio3), typeof(ITab_Studio4), typeof(ITab_Studio5), typeof(ITab_Studio6), typeof(ITab_Studio7), typeof(ITab_Studio8), typeof(ITab_Studio9), typeof(ITab_Studio10), typeof(ITab_Studio11), typeof(ITab_Studio12) };
            var all = DefDatabase<StudioInspectTabDef>.AllDefsListForReading;
            foreach (var t in all) if (t.tabClass == null) t.tabClass = slots.FirstOrDefault(s => !all.Any(o => o.tabClass == s));
            foreach (var t in all)
            {
                if (t.tabClass == null || !typeof(ITab_StudioBase).IsAssignableFrom(t.tabClass)) { Log.Error("[Studio Events] " + t.defName + ": tabClass must be one of the ITab_Studio slots (at most 12 tabs per mod)."); continue; }
                var tab = InspectTabManager.GetSharedInstance(t.tabClass);
                foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading)
                {
                    if (!t.Gives(d)) continue;
                    if (d.inspectorTabs == null) d.inspectorTabs = new List<Type>();
                    if (!d.inspectorTabs.Contains(t.tabClass)) d.inspectorTabs.Add(t.tabClass);
                    if (d.inspectorTabsResolved == null) d.inspectorTabsResolved = new List<InspectTabBase>();
                    if (!d.inspectorTabsResolved.Contains(tab)) { d.inspectorTabsResolved.Add(tab); n++; }
                }
            }
            if (Prefs.DevMode && n > 0) Log.Message("[Studio Events] inspect tabs added to " + n + " kinds of things");
        }
    }
}
