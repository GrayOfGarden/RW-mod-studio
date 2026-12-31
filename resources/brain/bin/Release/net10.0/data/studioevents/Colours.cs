// Studio Events, part 42: COLOURS THAT CHANGE. The game multiplies a picture (or the part its mask says) by a colour; this decides which one.
//  - CompProperties_StudioColour on an item, weapon, clothes, building or plant: a list of colours, each with its conditions (damaged, with
//    power, at night, cold, rotten, held by somebody in combat...). The first one that is true wins. Also: the player may choose the colour
//    with a button of the thing (choices) or in the mod options (option = the key of a setting of kind Colour).
//  - ModExtension_StudioColours on a race, gene, trait or HediffDef: the same for the skin (or the whole animal) and the hair of whoever is or
//    has it. In a hediff a colour can belong to a part of its severity, and grow with it: a sickness that turns people blue little by little.
//  - Action_ChangeColour: a rule or a story gives a colour to somebody or something for some hours.
// No Harmony: things use ThingComp.ForceColor; pawns get a sub worker on the parts of their drawing that the game colours.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    public enum ThingWhen
    {
        Always, DamagedBelow, Powered, HasFuel, FuelBelow, InUse, OnFire, Night, InSunlight, InDarkness, Outdoors, ColderThan, HotterThan, Raining, Season, Biome,
        QualityFrom, Enemy, Held, Worn, StackFrom, RottenOver, GrownOver, WorldEvent, Option, PersonNear,
        NestAliveFrom, NestCountFrom, NestDaysFrom, NestNeedsCare, NestHurtWithin,   // living nests (Nests.cs)
        FilledFrom, HoldsThing, InStorage,   // a storage: how full, what it holds; a thing: it is kept in one
        ClassOn,   // a place where they learn: there is class now (School.cs)
        TastesOf,   // a dish or an ingredient (Kitchen.cs)
        StrainFrom, AgedFrom,   // a plant or a seed: how good its strain is (Farm.cs); a building where things age: how far (Aging.cs)
        ShowsDead, ShowsColonist,   // a statue of somebody (Portraits.cs)
    }
    public enum ColourPart { Skin, Hair, Both }

    /// <summary>One condition about a thing. "not" turns it around.</summary>
    public class StudioThingWhen : RuleWhen
    {
        public static Func<Thing, int> Strain; public static Func<Thing, float> Aged;   // set by Farm.cs and Aging.cs
        public static Func<Thing, string, bool> Tastes; public string taste;   // set by Kitchen.cs
        public static Func<Thing, bool> ShowsDead;                // set by Portraits.cs, when the mod has statues of people
        public static Func<StudioThingWhen, Thing, bool> Nest;     // set by Nests.cs, when the mod has nests
        public static Pawn Holder(Thing t) => t is Apparel a && a.Wearer != null ? a.Wearer : (t.ParentHolder as Pawn_EquipmentTracker)?.pawn;
        public ThingWhen kind = ThingWhen.Always; public bool not; public float value = -1f;
        public Season season = Season.Winter; public BiomeDef biome; public ThingDef thing; public GameConditionDef condition; public string key;
        float V(float d) => value >= 0f ? value : d;
        public override bool Is(Thing t, Pawn holder) => Check(t);
        public bool Check(Thing t) { bool r; try { r = Raw(t); } catch { r = false; } return not ? !r : r; }
        bool Raw(Thing t)
        {
            var map = t.MapHeld;
            switch (kind)
            {
                case ThingWhen.DamagedBelow: return t.def.useHitPoints && t.HitPoints < t.MaxHitPoints * V(0.5f);
                case ThingWhen.Powered: return t.TryGetComp<CompPowerTrader>() is CompPowerTrader p && p.PowerOn;
                case ThingWhen.HasFuel: return t.TryGetComp<CompRefuelable>() is CompRefuelable f && f.HasFuel;
                case ThingWhen.FuelBelow: return t.TryGetComp<CompRefuelable>() is CompRefuelable g && g.FuelPercentOfMax < V(0.25f);
                case ThingWhen.InUse: return t.Spawned && map.mapPawns.AllPawnsSpawned.Any(x => x.CurJob != null && x.CurJob.targetA.Thing == t && x.pather != null && !x.pather.Moving);
                case ThingWhen.OnFire: return t.IsBurning();
                case ThingWhen.Night: return map != null && GenCelestial.CurCelestialSunGlow(map) < 0.35f;
                case ThingWhen.InSunlight: return map != null && !t.PositionHeld.Roofed(map) && map.skyManager.CurSkyGlow >= V(0.5f);
                case ThingWhen.InDarkness: return map != null && map.glowGrid.PsychGlowAt(t.PositionHeld) == PsychGlow.Dark;
                case ThingWhen.Outdoors: return map != null && !t.PositionHeld.Roofed(map);
                case ThingWhen.ColderThan: return t.AmbientTemperature < value;
                case ThingWhen.HotterThan: return t.AmbientTemperature > V(30f);
                case ThingWhen.Raining: return map != null && map.weatherManager.RainRate > 0.1f && !t.PositionHeld.Roofed(map);
                case ThingWhen.Season: return map != null && GenLocalDate.Season(map) == season;
                case ThingWhen.Biome: return map != null && biome != null && map.Biome == biome;
                case ThingWhen.QualityFrom: return t.TryGetQuality(out var q) && (int)q >= V(4f);
                case ThingWhen.Enemy: return (t.Faction ?? Holder(t)?.Faction) is Faction o && o.HostileTo(Faction.OfPlayer);
                case ThingWhen.Held: return Holder(t)?.equipment?.Primary == t;
                case ThingWhen.Worn: return t is Apparel a && a.Wearer != null;
                case ThingWhen.StackFrom: return t.stackCount >= V(t.def.stackLimit);
                case ThingWhen.RottenOver: return t.TryGetComp<CompRottable>() is CompRottable r && r.RotProgressPct > V(0.5f);
                case ThingWhen.ClassOn: return LessonHook.inClass != null && LessonHook.inClass(t);
                case ThingWhen.TastesOf: return Tastes != null && Tastes(t, taste);
                case ThingWhen.StrainFrom: return Strain != null && Strain(t) >= V(1f);
                case ThingWhen.AgedFrom: return Aged != null && Aged(t) >= V(1f);
                case ThingWhen.FilledFrom: return t is Building_Storage fs && fs.Spawned && fs.slotGroup.HeldThings.Count() >= Mathf.Max(0.001f, V(1f)) * Mathf.Max(1, fs.def.building.maxItemsInCell) * fs.def.size.Area - 0.001f;
                case ThingWhen.HoldsThing: return t is Building_Storage hs && hs.Spawned && thing != null && hs.slotGroup.HeldThings.Where(x => x.def == thing).Sum(x => x.stackCount) >= Mathf.Max(1f, V(1f));
                case ThingWhen.InStorage: return t.Spawned && t.Position.GetEdifice(map) is Building_Storage;
                case ThingWhen.ShowsDead: return ShowsDead != null && ShowsDead(t);
                case ThingWhen.ShowsColonist: return StudioBonds.Shown != null && StudioBonds.Shown(t) is Pawn sp && !sp.Dead && sp.IsColonist;
                case ThingWhen.GrownOver: return t is Plant pl && pl.Growth > V(0.95f);
                case ThingWhen.WorldEvent: return map != null && condition != null && map.gameConditionManager.ConditionIsActive(condition);
                case ThingWhen.Option: return !key.NullOrEmpty() && (value >= 0f ? Mathf.Abs(StudioSettings.Get(key) - value) < 0.0001f : StudioSettings.Get(key) > 0.5f);
                case ThingWhen.PersonNear: { if (map == null) return false; float d = V(8f); foreach (var x in map.mapPawns.FreeColonistsAndPrisonersSpawned) if (x.Position.DistanceTo(t.PositionHeld) <= d) return true; return false; }
                case ThingWhen.NestAliveFrom: case ThingWhen.NestCountFrom: case ThingWhen.NestDaysFrom: case ThingWhen.NestNeedsCare: case ThingWhen.NestHurtWithin: return Nest != null && Nest(this, t);
                default: return true;
            }
        }
    }

    /// <summary>One colour and when it is seen.</summary>
    public class StudioColour
    {
        public string label;                                       // only to find it in the Studio
        public Color color = Color.white;
        public float strength = 1f;                                // 1 = this colour, 0.5 = half way from the one it has
        public string option;                                      // the colour comes from this mod option (a setting of kind Colour)
        public ColourPart part = ColourPart.Skin;                  // people: skin or hair. Animals: Skin = the whole animal
        public bool any;                                           // true: one condition is enough
        public List<StudioThingWhen> things;                       // about the thing (or the place of the pawn)
        public List<StudioWhen> conditions;                        // about the pawn: the one with the hediff, or who holds or wears the thing
        public FloatRange severity = new FloatRange(0f, 9999f);    // hediffs: only between these
        public bool grow;                                          // hediffs: stronger with the severity, whole at the top of the range
        public Color Now => option.NullOrEmpty() ? color : StudioPaint.Unpack(StudioSettings.Get(option));
        public bool True(Thing t, Pawn p)
        {
            int n = (things?.Count ?? 0) + (conditions?.Count ?? 0); if (n == 0) return true;
            bool A(StudioThingWhen w) => w.Check(t); bool B(StudioWhen w) => p != null && w.Check(p);
            return any ? things != null && things.Any(A) || conditions != null && conditions.Any(B) : (things == null || things.All(A)) && (conditions == null || conditions.All(B));
        }
        public float Strength(Hediff h)
        {
            if (h == null || !grow) return strength; float top = severity.max < 999f ? severity.max : h.def.maxSeverity < 999f ? h.def.maxSeverity : h.def.lethalSeverity > 0f ? h.def.lethalSeverity : 1f;
            return strength * Mathf.InverseLerp(severity.min, top, h.Severity);
        }
    }

    // ================================================================================ things
    public class CompProperties_StudioColour : CompProperties
    {
        public List<StudioColour> colours = new List<StudioColour>();
        public List<Color> choices;                                // the player chooses among these with a button of the thing
        public string option;                                      // or once for all of them, in the mod options
        public CompProperties_StudioColour() { compClass = typeof(CompStudioColour); }
        public override void ResolveReferences(ThingDef parentDef) { base.ResolveReferences(parentDef); if (parentDef.thingClass == typeof(Plant)) parentDef.thingClass = typeof(StudioColourPlant); }
    }

    /// <summary>A plant of the usual kind with colours. The game's shader for plants (the one that moves them in the wind) knows no colours, so the
    /// picture itself is coloured, once for each colour. Its young, leafless and polluted pictures only take the colours of the conditions.</summary>
    public class StudioColourPlant : Plant
    {
        Graphic from, made; Color32 with;
        public override Graphic Graphic
        {
            get
            {
                var g = base.Graphic; if (g == null || LifeStage == PlantLifeStage.Sowing) return g;
                Color? c = g.path == def.graphicData?.texPath ? DrawColor : GetComp<CompStudioColour>()?.ForceColor(); if (!c.HasValue || c.Value.r > 0.995f && c.Value.g > 0.995f && c.Value.b > 0.995f) return g;
                Color32 q = c.Value; if (made != null && from == g && q.r == with.r && q.g == with.g && q.b == with.b) return made;
                from = g; with = q; return made = new StudioTinted(g, g is Graphic_Random r ? r.SubGraphicFor(this) : g, this, q);
            }
        }
    }
    /// <summary>A picture times a colour (only where its mask "_m" is red, when it has one).</summary>
    public class StudioTinted : Graphic
    {
        static readonly Dictionary<(Texture, int), Material> done = new Dictionary<(Texture, int), Material>();
        readonly Material mat;
        public StudioTinted(Graphic g, Graphic one, Thing t, Color32 c)
        {
            data = g.data; path = g.path; drawSize = g.drawSize; color = c; var m = one.MatSingleFor(t); var key = (m.mainTexture, c.r * 65536 + c.g * 256 + c.b);
            if (!done.TryGetValue(key, out mat) || mat == null) done[key] = mat = MaterialPool.MatFrom(new MaterialRequest(Paint(m.mainTexture, ContentFinder<Texture2D>.Get(one.path + "_m", false), c), m.shader));
        }
        public override Material MatSingle => mat;
        public override Material MatAt(Rot4 rot, Thing thing = null) => mat;
        public override Material MatSingleFor(Thing thing) => mat;
        static Color32[] Read(Texture t, int w, int h, out Texture2D into)
        {
            var rt = RenderTexture.GetTemporary(w, h, 0, RenderTextureFormat.ARGB32, RenderTextureReadWrite.Linear); var was = RenderTexture.active; Graphics.Blit(t, rt); RenderTexture.active = rt;
            into = new Texture2D(w, h, TextureFormat.RGBA32, true); into.ReadPixels(new Rect(0, 0, w, h), 0, 0); RenderTexture.active = was; RenderTexture.ReleaseTemporary(rt); return into.GetPixels32();
        }
        static Texture2D Paint(Texture t, Texture mask, Color32 c)
        {
            var p = Read(t, t.width, t.height, out var x); Color32[] m = null; if (mask != null) { m = Read(mask, t.width, t.height, out var y); UnityEngine.Object.Destroy(y); }
            for (int i = 0; i < p.Length; i++) { int k = m == null ? 255 : m[i].r; if (k == 0) continue; byte F(byte v, byte by) => (byte)(v * (255 * 255 - k * (255 - by)) / (255 * 255)); p[i].r = F(p[i].r, c.r); p[i].g = F(p[i].g, c.g); p[i].b = F(p[i].b, c.b); }
            x.SetPixels32(p); x.filterMode = t.filterMode; x.anisoLevel = t.anisoLevel; x.name = t.name + "_coloured"; x.Apply(true, true); return x;
        }
    }
    public class CompStudioColour : ThingComp
    {
        public CompProperties_StudioColour Props => (CompProperties_StudioColour)props;
        Color? now, chosen, dyed, put;        // seen now; chosen by the player; its dye before a condition covered it, and what covered it
        public string Seen => now.HasValue ? StudioColours.Text(now.Value) : "its own";
        public Color? Chosen => chosen;

        Color Base => chosen ?? (Props.option.NullOrEmpty() ? parent.def.MadeFromStuff && parent.Stuff != null ? parent.def.GetColorForStuff(parent.Stuff) : parent.def.graphicData?.color ?? Color.white : StudioPaint.Unpack(StudioSettings.Get(Props.option)));
        public override Color? ForceColor() => now;

        /// <summary>Which colour it has now. Draws it again only when that changed.</summary>
        public void Refresh()
        {
            Color? want = null; var temp = StudioColours.TempOf(parent); var dye = parent.GetComp<CompColorable>(); bool dyeOn = dye != null && dye.Active && put == null;
            Color from = put.HasValue && dyed.HasValue ? dyed.Value : dyeOn ? dye.Color : Base;
            if (temp != null) want = Color.Lerp(from, temp.color, temp.strength);
            else { var p = StudioColours.Holder(parent); foreach (var c in Props.colours) if (c.True(parent, p)) { want = Color.Lerp(from, c.Now, c.strength); break; } }
            bool cover = want.HasValue; if (want == null && (chosen.HasValue || !Props.option.NullOrEmpty())) want = Base;
            // dyed clothes and things with a colour of their own (CompColorable) go before anything else in the game: cover it, and give it back later
            if (dye != null && (dye.Active || put.HasValue))
            {
                if (cover) { if (put == null) dyed = dye.Active ? dye.Color : (Color?)null; if (put == null || !Same(put.Value, want.Value)) { put = want; dye.SetColor(want.Value); } }
                else if (put.HasValue) { bool mine = Same(dye.Color, put.Value); put = null; if (mine) { if (dyed.HasValue) dye.SetColor(dyed.Value); else dye.Disable(); } dyed = null; }
            }
            if (now.HasValue == want.HasValue && (!want.HasValue || Same(now.Value, want.Value))) return;
            now = want; parent.Notify_ColorChanged();
        }
        static bool Same(Color a, Color b) => Mathf.Abs(a.r - b.r) + Mathf.Abs(a.g - b.g) + Mathf.Abs(a.b - b.b) < 0.004f;
        public void Choose(Color? c) { chosen = c; Refresh(); }

        public override void PostSpawnSetup(bool respawningAfterLoad) { base.PostSpawnSetup(respawningAfterLoad); Refresh(); }
        public override void PostExposeData()
        {
            base.PostExposeData(); Scribe_Values.Look(ref chosen, "studioColour"); Scribe_Values.Look(ref dyed, "studioDyed"); Scribe_Values.Look(ref put, "studioCovered"); Scribe_Values.Look(ref now, "studioColourNow");
        }
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            foreach (var g in base.CompGetGizmosExtra()) yield return g;
            if (Props.choices.NullOrEmpty() || parent.Faction != null && parent.Faction != Faction.OfPlayer) yield break;
            yield return new Command_Action
            {
                defaultLabel = StudioSay.T("Colour", "Color"), defaultDesc = StudioSay.T("Choose the colour of this one.", "Elige el color de este."), icon = BaseContent.WhiteTex, defaultIconColor = chosen ?? parent.DrawColor,
                action = () => Find.WindowStack.Add(new Dialog_StudioColour(Props.choices, chosen, c => { foreach (var t in Find.Selector.SelectedObjects.OfType<ThingWithComps>().Where(x => x.def == parent.def).ToList()) t.GetComp<CompStudioColour>()?.Choose(c); Choose(c); })),
            };
        }
    }

    /// <summary>Squares of colour to choose from.</summary>
    public class Dialog_StudioColour : Window
    {
        readonly List<Color> list; readonly Color? had; readonly Action<Color?> done; const float S = 38f; const int Row = 8;
        public Dialog_StudioColour(List<Color> list, Color? had, Action<Color?> done) { this.list = list; this.had = had; this.done = done; doCloseX = true; closeOnClickedOutside = true; }
        public override Vector2 InitialSize => new Vector2(Row * S + 44f, Mathf.CeilToInt(list.Count / (float)Row) * S + 120f);
        public override void DoWindowContents(Rect r)
        {
            Widgets.Label(new Rect(r.x, r.y, r.width - 30f, 26f), StudioSay.T("Choose a colour", "Elige un color"));
            for (int i = 0; i < list.Count; i++)
            {
                var q = new Rect(r.x + i % Row * S, r.y + 32f + i / Row * S, S - 4f, S - 4f); if (had.HasValue && had.Value == list[i]) Widgets.DrawBoxSolid(q.ExpandedBy(2f), Color.white);
                Widgets.DrawBoxSolid(q, list[i]); Widgets.DrawHighlightIfMouseover(q); if (Widgets.ButtonInvisible(q)) { done(list[i]); Close(); }
            }
            if (Widgets.ButtonText(new Rect(r.x, r.yMax - 32f, 170f, 30f), StudioSay.T("As it was", "Como estaba"))) { done(null); Close(); }
        }
    }

    // ================================================================================ people and animals
    /// <summary>On a race, a gene, a trait or a hediff.</summary>
    public class ModExtension_StudioColours : DefModExtension { public List<StudioColour> colours = new List<StudioColour>(); }

    /// <summary>A colour that a rule or a story gave for some time.</summary>
    public class StudioTempColour : IExposable
    {
        public Thing thing; public Color color = Color.white; public float strength = 1f; public ColourPart part; public int until;
        public void ExposeData() { Scribe_References.Look(ref thing, "thing"); Scribe_Values.Look(ref color, "color", Color.white); Scribe_Values.Look(ref strength, "strength", 1f); Scribe_Values.Look(ref part, "part"); Scribe_Values.Look(ref until, "until"); }
    }

    /// <summary>What happens to the colour of a pawn: seen = its own * keep + add.</summary>
    public class StudioMix
    {
        public float keepSkin = 1f, keepHair = 1f; public Color addSkin = new Color(0, 0, 0, 0), addHair = new Color(0, 0, 0, 0);
        public bool Empty => keepSkin > 0.995f && keepHair > 0.995f;
        public void Put(ColourPart part, Color c, float s)
        {
            s = Mathf.Clamp01(s); if (s <= 0f) return;
            if (part != ColourPart.Hair) { keepSkin *= 1f - s; addSkin = addSkin * (1f - s) + c * s; }
            if (part != ColourPart.Skin) { keepHair *= 1f - s; addHair = addHair * (1f - s) + c * s; }
        }
        static float D(Color a, Color b) => Mathf.Abs(a.r - b.r) + Mathf.Abs(a.g - b.g) + Mathf.Abs(a.b - b.b);
        public bool Like(StudioMix o) => Mathf.Abs(keepSkin - o.keepSkin) + D(addSkin, o.addSkin) + Mathf.Abs(keepHair - o.keepHair) + D(addHair, o.addHair) < 0.03f;
    }

    public class PawnRenderSubWorker_StudioColour : PawnRenderSubWorker
    {
        public override void EditMaterialPropertyBlock(PawnRenderNode node, Material material, PawnDrawParms parms, ref MaterialPropertyBlock block)
        {
            if (block == null || material == null || parms.pawn == null || parms.Statue || !StudioColours.Mixes.TryGetValue(parms.pawn.thingIDNumber, out var m)) return;
            bool hair = node is PawnRenderNode_Hair || node.Props.colorType == PawnRenderNodeProperties.AttachmentColorType.Hair; float k = hair ? m.keepHair : m.keepSkin; if (k > 0.995f) return;
            Color add = hair ? m.addHair : m.addSkin, had = block.GetColor(ShaderPropertyIDs.Color), t = parms.tint; if (had.a <= 0f) had = t * material.color;
            block.SetColor(ShaderPropertyIDs.Color, new Color(had.r * k + add.r * t.r, had.g * k + add.g * t.g, had.b * k + add.b * t.b, had.a));
        }
    }

    public class Action_ChangeColour : EventAction
    {
        public Color color = Color.white; public float strength = 1f, hours = 6f; public ColourPart part = ColourPart.Skin;
        public Action_ChangeColour() { StudioColours.Used = true; StudioColours.Ruled = Ruled; }
        static bool Ruled(ThingDef d) => d.comps.OfType<CompProperties_Events>().Any(e => e.rules != null && e.rules.Any(r => r.actions != null && r.actions.Any(a => a is Action_ChangeColour)));
        public override void Do(EventContext c, Thing t)
        {
            if (t == null) return; if (t is Corpse q && q.InnerPawn != null) t = q.InnerPawn;
            var twc = t as ThingWithComps; if (!(t is Pawn) && twc?.GetComp<CompStudioColour>() == null) { if (twc?.GetComp<CompColorable>() != null) t.SetColor(Color.Lerp(t.DrawColor, color, strength)); return; }
            StudioColours.Give(t, color, strength, part, hours);
        }
    }

    /// <summary>Looks at everything that may change colour, a part of it each time.</summary>
    public class GameComponent_StudioColours : GameComponent
    {
        public List<StudioTempColour> temps = new List<StudioTempColour>(); int phase;
        public GameComponent_StudioColours(Game game) { StudioColours.Mixes.Clear(); StudioColours.Comp = this; }
        public override void ExposeData()
        {
            base.ExposeData(); Scribe_Collections.Look(ref temps, "studioColours", LookMode.Deep);
            if (Scribe.mode == LoadSaveMode.PostLoadInit) { if (temps == null) temps = new List<StudioTempColour>(); temps.RemoveAll(x => x?.thing == null); }
        }
        public override void FinalizeInit() { base.FinalizeInit(); StudioColours.Comp = this; LongEventHandler.ExecuteWhenFinished(() => StudioColours.All()); }
        public override void GameComponentTick()
        {
            int t = Find.TickManager.TicksGame; if (t % 30 != 0 || !StudioColours.Any) return;
            if (temps.Count > 0) { var over = temps.Where(x => x.thing == null || x.thing.Destroyed || t >= x.until).ToList(); foreach (var x in over) { temps.Remove(x); if (x.thing != null && !x.thing.Destroyed) StudioColours.Look(x.thing); } }
            phase = (phase + 1) % 4; foreach (var map in Find.Maps) StudioColours.Pass(map, phase);
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioColours
    {
        public static bool Used; public static Func<ThingDef, bool> Ruled; public static GameComponent_StudioColours Comp;
        public static readonly Dictionary<int, StudioMix> Mixes = new Dictionary<int, StudioMix>();
        static readonly List<ThingDef> things = new List<ThingDef>(); static readonly bool carried, pawns;
        static readonly Dictionary<Def, List<StudioColour>> of = new Dictionary<Def, List<StudioColour>>();
        public static bool Any => things.Count > 0 || pawns;

        static StudioColours()
        {
            StudioPaint.Again = All;
            // a thing with a rule that changes its colour needs the part that draws it
            if (Used && Ruled != null) foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading)
                if (d.comps != null && d.race == null && d.graphicData != null && !d.comps.Any(c => c is CompProperties_StudioColour) && Ruled(d)) { var c = new CompProperties_StudioColour(); d.comps.Add(c); c.ResolveReferences(d); }
            things.AddRange(DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.comps != null && d.race == null && d.comps.Any(c => c is CompProperties_StudioColour))); carried = things.Any(d => d.IsWeapon || d.IsApparel);
            foreach (var d in ((IEnumerable<Def>)DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.race != null)).Concat(DefDatabase<HediffDef>.AllDefsListForReading).Concat(DefDatabase<GeneDef>.AllDefsListForReading).Concat(DefDatabase<TraitDef>.AllDefsListForReading))
                if (d.GetModExtension<ModExtension_StudioColours>() is ModExtension_StudioColours x && x.colours.Count > 0) of[d] = x.colours;
            pawns = Used || of.Count > 0; if (!pawns) return;
            foreach (var t in DefDatabase<PawnRenderTreeDef>.AllDefsListForReading) if (t.root != null) Put(t.root);
            foreach (var l in DefDatabase<GeneDef>.AllDefsListForReading.Select(d => d.renderNodeProperties).Concat(DefDatabase<HediffDef>.AllDefsListForReading.Select(d => d.RenderNodeProperties)).Concat(DefDatabase<TraitDef>.AllDefsListForReading.SelectMany(d => d.degreeDatas).Select(d => d.RenderNodeProperties))) if (l != null) foreach (var n in l) Put(n);
        }
        static readonly Type[] Body = { typeof(PawnRenderNode_Body), typeof(PawnRenderNode_Head), typeof(PawnRenderNode_AnimalPart), typeof(PawnRenderNode_Hair), typeof(PawnRenderNode_Beard), typeof(PawnRenderNode_Stump) };
        static void Put(PawnRenderNodeProperties n)
        {
            if (n.colorType != PawnRenderNodeProperties.AttachmentColorType.Custom || n.nodeClass != null && Body.Any(b => b.IsAssignableFrom(n.nodeClass)))
            { if (n.subworkerClasses == null) n.subworkerClasses = new List<Type>(); if (!n.subworkerClasses.Contains(typeof(PawnRenderSubWorker_StudioColour))) n.subworkerClasses.Add(typeof(PawnRenderSubWorker_StudioColour)); }
            if (n.children != null) foreach (var c in n.children) Put(c);
        }

        public static Pawn Holder(Thing t) => StudioThingWhen.Holder(t);
        public static string Text(Color c) => Mathf.RoundToInt(c.r * 255f) + "," + Mathf.RoundToInt(c.g * 255f) + "," + Mathf.RoundToInt(c.b * 255f);

        public static StudioTempColour TempOf(Thing t) { var l = Comp?.temps; if (l != null) for (int i = l.Count - 1; i >= 0; i--) if (l[i].thing == t) return l[i]; return null; }
        public static void Give(Thing t, Color c, float s, ColourPart part, float hours)
        {
            if (Comp == null) return; Comp.temps.RemoveAll(x => x.thing == t && x.part == part); Comp.temps.Add(new StudioTempColour { thing = t, color = c, strength = s, part = part, until = Find.TickManager.TicksGame + Mathf.Max(60, Mathf.RoundToInt(hours * 2500f)) }); Look(t);
        }
        /// <summary>Everything at once (a game was loaded, an option was changed).</summary>
        public static void All() { if (Current.ProgramState != ProgramState.Playing || !Any) return; foreach (var map in Find.Maps) for (int i = 0; i < 4; i++) Pass(map, i); }
        public static void Look(Thing t) { try { if (t is Pawn p) Paint(p); else (t as ThingWithComps)?.GetComp<CompStudioColour>()?.Refresh(); } catch (Exception e) { Log.WarningOnce("[Studio Events] colour of " + t.def.defName + ": " + e.Message, t.def.shortHash ^ 0x3c01); } }
        public static void Pass(Map map, int phase)
        {
            for (int i = 0; i < things.Count; i++) { var l = map.listerThings.ThingsOfDef(things[i]); for (int k = l.Count - 1; k >= 0; k--) if (l[k].thingIDNumber % 4 == phase) Look(l[k]); }
            if (!carried && !pawns) return; var all = map.mapPawns.AllPawnsSpawned;
            for (int i = all.Count - 1; i >= 0; i--)
            {
                var p = all[i]; if (p.thingIDNumber % 4 != phase) continue; if (pawns) Look(p); if (!carried) continue;
                if (p.equipment?.Primary is Thing w && things.Contains(w.def)) Look(w); if (p.apparel != null) { var ap = p.apparel.WornApparel; for (int k = ap.Count - 1; k >= 0 && k < ap.Count; k--) if (things.Contains(ap[k].def)) Look(ap[k]); }
            }
        }
        /// <summary>The colours of one pawn, from its race, traits, genes and hediffs, and from the rules.</summary>
        static void Paint(Pawn p)
        {
            StudioMix m = null; void Add(Def d, Hediff h) { if (!of.TryGetValue(d, out var l)) return; var done = new HashSet<ColourPart>(); foreach (var c in l) { if (done.Contains(c.part) || h != null && !c.severity.Includes(h.Severity) || !c.True(p, p)) continue; done.Add(c.part); if (m == null) m = new StudioMix(); m.Put(c.part, c.Now, c.Strength(h)); } }
            Add(p.def, null); if (p.story?.traits != null) foreach (var t in p.story.traits.allTraits) if (!t.Suppressed) Add(t.def, null);
            if (p.genes != null) { var g = p.genes.GenesListForReading; for (int i = 0; i < g.Count; i++) if (g[i].Active) Add(g[i].def, null); }
            var hs = p.health.hediffSet.hediffs; for (int i = 0; i < hs.Count; i++) Add(hs[i].def, hs[i]);
            if (Comp != null) foreach (var t in Comp.temps) if (t.thing == p) { if (m == null) m = new StudioMix(); m.Put(t.part, t.color, t.strength); }
            Mixes.TryGetValue(p.thingIDNumber, out var had); if (m != null && m.Empty) m = null; if (m == null && had == null || m != null && had != null && m.Like(had)) return;
            if (m == null) Mixes.Remove(p.thingIDNumber); else Mixes[p.thingIDNumber] = m; p.Drawer?.renderer?.SetAllGraphicsDirty();
        }
        /// <summary>For the test: what a pawn looks like now.</summary>
        public static string Seen(Pawn p) { Paint(p); return !Mixes.TryGetValue(p.thingIDNumber, out var m) ? "its own" : (m.keepSkin < 0.995f ? "skin " + Text(m.addSkin) + " keeps " + m.keepSkin.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture) : "") + (m.keepHair < 0.995f ? " hair " + Text(m.addHair) + " keeps " + m.keepHair.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture) : ""); }
    }
}
