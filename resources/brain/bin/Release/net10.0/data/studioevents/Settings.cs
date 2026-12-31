// Studio Events, part 14: your mod's settings page and key bindings.
//  - StudioSettingsDef: switches and sliders shown in the game's Options -> Mod settings -> <your mod>. Rules can depend
//    on them (rule fields setting + settingAtLeast), so players can turn your features on/off or tune them.
//  - Key bindings: a KeyBindingDef with rules (ModExtension_Events, trigger KeyPressed) - pressing the key runs them on
//    every selected pawn or thing (or once with nothing selected). Players can change the key in the game's Controls.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    public enum SettingKind { Switch, Slider, WholeNumber, Choice, Title, Colour }

    public class StudioChoice { [MustTranslate] public string label; public float value; }

    public class StudioSetting
    {
        public string key = "setting";
        [MustTranslate] public string label;
        [MustTranslate] public string description;
        public SettingKind kind = SettingKind.Switch;
        public float defaultValue = 1f;            // a switch: 1 = on, 0 = off
        public float min = 0f, max = 1f;
        public float step = 0f;                    // a slider goes in steps of this (0 = smooth)
        public string unit;                        // shown after the number; "%" shows 0.5 as 50%
        public List<StudioChoice> choices;         // kind Choice
        public List<StudioChange> changes;         // the numbers and things it changes (Tweaks.cs)
    }

    public class StudioSettingsDef : Def
    {
        public List<StudioSetting> settings = new List<StudioSetting>();
        // once everything is loaded, the things get the numbers the player chose
        public override void ResolveReferences() { base.ResolveReferences(); if (settings.Any(s => s.changes != null)) { Tweaks.Forget(); LongEventHandler.ExecuteWhenFinished(Tweaks.Apply); } }
    }

    public class StudioModSettings : ModSettings
    {
        public Dictionary<string, float> values = new Dictionary<string, float>();
        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_Collections.Look(ref values, "values", LookMode.Value, LookMode.Value);
            if (values == null) values = new Dictionary<string, float>();
        }
    }

    /// <summary>A colour in the mod options is one number: red, green and blue, 0 to 255 each. Again = Colours.cs looks at everything once more.</summary>
    public static class StudioPaint
    {
        public static Action Again;
        public static float Pack(Color c) => Mathf.RoundToInt(Mathf.Clamp01(c.r) * 255f) * 65536 + Mathf.RoundToInt(Mathf.Clamp01(c.g) * 255f) * 256 + Mathf.RoundToInt(Mathf.Clamp01(c.b) * 255f);
        public static Color Unpack(float f) { int n = Mathf.Clamp(Mathf.RoundToInt(f), 0, 16777215); return new Color((n >> 16) / 255f, (n >> 8 & 255) / 255f, (n & 255) / 255f); }
    }

    /// <summary>The mod's entry in Options -> Mod settings (only when it has a StudioSettingsDef).</summary>
    public class StudioMod : Mod
    {
        public static StudioModSettings Settings;
        Vector2 scroll; float height;
        public StudioMod(ModContentPack content) : base(content) { Settings = GetSettings<StudioModSettings>(); }
        public override string SettingsCategory() => DefDatabase<StudioSettingsDef>.DefCount > 0 ? Content.Name : null;
        static string Show(StudioSetting s, float v) => s.unit == "%" ? v.ToString("P0") : (s.kind == SettingKind.WholeNumber ? Mathf.RoundToInt(v).ToString() : v.ToString("0.##")) + (s.unit.NullOrEmpty() ? "" : " " + s.unit);
        public override void DoSettingsWindowContents(Rect inRect)
        {
            var all = DefDatabase<StudioSettingsDef>.AllDefsListForReading.SelectMany(d => d.settings).ToList();
            var view = new Rect(0f, 0f, inRect.width - 16f, height > 0f ? height : all.Count * 62f + 40f);      // measured the first time it is drawn: long names and explanations take more lines
            Widgets.BeginScrollView(inRect, ref scroll, view);
            var list = new Listing_Standard(); list.Begin(view); bool moved = false, painted = false;
            foreach (var s in all)
            {
                if (s.kind == SettingKind.Title) { list.Gap(6f); Text.Font = GameFont.Medium; list.Label(s.label ?? s.key); Text.Font = GameFont.Small; if (!s.description.NullOrEmpty()) list.Label(s.description); list.GapLine(6f); continue; }
                float v = StudioSettings.Get(s.key), nv = v;
                if (s.kind == SettingKind.Switch) { bool on = v > 0.5f; list.CheckboxLabeled(s.label ?? s.key, ref on, s.description); nv = on ? 1f : 0f; }
                else if (s.kind == SettingKind.Choice)
                {
                    var now = s.choices?.FirstOrDefault(c => Mathf.Abs(c.value - v) < 0.0001f);
                    if (list.ButtonTextLabeled(s.label ?? s.key, now?.label ?? v.ToString("0.##")) && s.choices != null)
                        Find.WindowStack.Add(new FloatMenu(s.choices.Select(c => new FloatMenuOption(c.label ?? c.value.ToString("0.##"), () => { StudioSettings.Set(s.key, c.value); Tweaks.Apply(); })).ToList()));
                }
                else if (s.kind == SettingKind.Colour)
                {
                    // one number for red, green and blue (Colours.cs): squares to choose from, and three sliders for any other
                    var c = StudioPaint.Unpack(v); list.Label(s.label ?? s.key, -1f, (TipSignal?)(s.description ?? "")); var row = list.GetRect(28f); Widgets.DrawBoxSolid(new Rect(row.x, row.y, 60f, 26f), c);
                    for (int i = 0; i < Easy.Length; i++) { var q = new Rect(row.x + 72f + i * 28f, row.y, 26f, 26f); Widgets.DrawBoxSolid(q, Easy[i]); Widgets.DrawHighlightIfMouseover(q); if (Widgets.ButtonInvisible(q)) nv = StudioPaint.Pack(Easy[i]); }
                    var had = c; c.r = Bar(list, StudioSay.T("red", "rojo"), c.r); c.g = Bar(list, StudioSay.T("green", "verde"), c.g); c.b = Bar(list, StudioSay.T("blue", "azul"), c.b); if (c != had) nv = StudioPaint.Pack(c);
                    if (nv != v) painted = true;
                }
                else
                {
                    string def = Mathf.Abs(v - s.defaultValue) > 0.0001f ? "  (" + Show(s, s.defaultValue) + ")" : "";
                    list.Label((s.label ?? s.key) + ": " + Show(s, v) + def, -1f, (TipSignal?)(s.description ?? ""));
                    float x = list.Slider(v, s.min, s.max);
                    // only a slider somebody moved: looking at the page must not round 36.9 to 37
                    if (Mathf.Abs(x - Mathf.Clamp(v, s.min, s.max)) <= (s.max - s.min) * 0.00001f) x = v;
                    else if (s.step > 0f) x = Mathf.Clamp(Mathf.Round(x / s.step) * s.step, s.min, s.max);
                    if (Mathf.Abs(x - v) > 0.00001f) nv = s.kind == SettingKind.WholeNumber ? Mathf.Round(x) : x;
                }
                if (nv != v) { StudioSettings.Set(s.key, nv); moved |= s.changes != null; }
                list.Gap(6f);
            }
            if (list.ButtonText("ResetAll".Translate())) { Settings.values.Clear(); moved = painted = true; }
            height = list.CurHeight + 10f; list.End();
            Widgets.EndScrollView();
            if (moved) Tweaks.Apply();
            if (painted) StudioPaint.Again?.Invoke();
        }
        static readonly Color[] Easy = { Color.white, new Color(0.55f, 0.55f, 0.55f), new Color(0.2f, 0.2f, 0.22f), new Color(0.8f, 0.2f, 0.16f), new Color(0.9f, 0.5f, 0.15f), new Color(0.93f, 0.8f, 0.25f), new Color(0.4f, 0.7f, 0.25f), new Color(0.2f, 0.62f, 0.6f), new Color(0.25f, 0.45f, 0.85f), new Color(0.55f, 0.3f, 0.75f), new Color(0.9f, 0.5f, 0.7f), new Color(0.5f, 0.33f, 0.2f) };
        static float Bar(Listing_Standard list, string name, float v)
        {
            var r = list.GetRect(22f); Widgets.Label(new Rect(r.x, r.y, 60f, 22f), name); int was = Mathf.RoundToInt(v * 255f), x = Mathf.RoundToInt(Widgets.HorizontalSlider(new Rect(r.x + 64f, r.y + 4f, r.width - 70f, 16f), was, 0f, 255f)); return x == was ? v : x / 255f;
        }
    }

    public static class StudioSettings
    {
        public static float Get(string key)
        {
            if (StudioMod.Settings != null && StudioMod.Settings.values.TryGetValue(key, out var v)) return v;
            foreach (var d in DefDatabase<StudioSettingsDef>.AllDefsListForReading) foreach (var s in d.settings) if (s.key == key) return s.defaultValue;
            return 1f;
        }
        public static void Set(string key, float v) { if (StudioMod.Settings != null) StudioMod.Settings.values[key] = v; }
    }

    /// <summary>Keys with rules: pressing one runs its rules on the selected pawns / things.</summary>
    public class GameComponent_StudioKeys : GameComponent
    {
        readonly Dictionary<KeyBindingDef, RuleState> states = new Dictionary<KeyBindingDef, RuleState>();
        List<KeyBindingDef> keys;
        public GameComponent_StudioKeys(Game game) { }
        public override void GameComponentOnGUI()
        {
            if (keys == null) keys = DefDatabase<KeyBindingDef>.AllDefsListForReading.Where(k => k.GetModExtension<ModExtension_Events>() != null).ToList();
            if (keys.Count == 0 || Find.CurrentMap == null) return;
            foreach (var k in keys)
            {
                if (!k.KeyDownEvent) continue;
                Press(k);
                Event.current.Use();
            }
        }
        public void Press(KeyBindingDef k)
        {
            var x = k.GetModExtension<ModExtension_Events>();
            if (!states.TryGetValue(k, out var st)) states[k] = st = new RuleState();
            var sel = Find.Selector.SelectedObjects.OfType<Thing>().ToList();
            if (Prefs.DevMode) Log.Message("[Studio Events] key " + k.defName + " pressed (" + sel.Count + " selected)");
            if (sel.Count == 0) { Runner.Fire(x.rules, st, Trigger.KeyPressed, new EventContext { map = Find.CurrentMap, cell = UI.MouseCell() }); return; }
            foreach (var t in sel) Runner.Fire(x.rules, st, Trigger.KeyPressed, new EventContext { self = t, holder = t as Pawn, map = t.MapHeld, cell = t.PositionHeld });
        }
    }
}

namespace __NS__
{
    /// <summary>How much time the mod's own code takes (measured around its game components), and the game's speed:
    /// written to the log during a self-test run ("performance check" in the Studio).</summary>
    public struct PerfScope : IDisposable
    {
        readonly long start;
        public PerfScope(bool _) { start = System.Diagnostics.Stopwatch.GetTimestamp(); }
        public void Dispose() { Perf.ticks += System.Diagnostics.Stopwatch.GetTimestamp() - start; }
    }
    public static class Perf
    {
        public static long ticks;
        public static PerfScope Measure() => new PerfScope(true);
        // the Studio's performance check: StudioPerf.txt in the mod folder (only measuring, time at normal speed)
        static bool? on;
        public static bool On
        {
            get
            {
                if (on == null)
                {
                    on = false;
                    try { var mod = LoadedModManager.RunningModsListForReading.FirstOrDefault(m => m.assemblies.loadedAssemblies.Contains(typeof(Perf).Assembly)); on = mod != null && System.IO.File.Exists(System.IO.Path.Combine(mod.RootDir, "StudioPerf.txt")); } catch { }
                }
                return on.Value;
            }
        }
    }
    public class GameComponent_StudioPerf : GameComponent
    {
        int startTick = -1; float startTime; long startCost; bool done;
        public GameComponent_StudioPerf(Game game) { }
        public override void FinalizeInit() { base.FinalizeInit(); if (Perf.On && !SelfTest.On && Find.TickManager != null) Find.TickManager.CurTimeSpeed = TimeSpeed.Normal; }
        public override void GameComponentTick()
        {
            if (done || !(SelfTest.On || Perf.On)) return;
            int now = Find.TickManager.TicksGame;
            if (startTick < 0) { if (now > 600) { startTick = now; startTime = Time.realtimeSinceStartup; startCost = Perf.ticks; } return; }
            if (now - startTick < 3000) return;
            done = true;
            float secs = Time.realtimeSinceStartup - startTime;
            double ms = (Perf.ticks - startCost) * 1000.0 / System.Diagnostics.Stopwatch.Frequency;
            Log.Message($"[Studio Events] performance: {(now - startTick) / secs:0} ticks per second (speed {Find.TickManager.CurTimeSpeed}); this mod's code: {ms / (now - startTick) * 1000:0.00} ms per 1000 ticks ({ms:0.0} ms in {now - startTick} ticks)");
        }
    }
}
