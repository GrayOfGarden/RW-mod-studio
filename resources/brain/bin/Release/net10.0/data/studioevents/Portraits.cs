// Studio Events: A STATUE OF SOMEBODY. A building that takes the look of a person of the game: body, head, hair, clothes, genes and weapon.
//  - CompProperties_StudioPortrait on a building: who it shows (the maker's friend, the best artist, the last one who died, the one the player
//    chooses...), the pose (weapon at rest, raised, aiming, resting on its point, a bust, lying on a tomb) and the side it looks to.
//    The picture of the building is only the base. The person is drawn on it, in the colour of the material (or in their own colours when
//    the building has no material).
//  - Rules everywhere can ask who the other one is for them (EventRule.otherBond), or for the one a statue shows: the same one, a lover,
//    family, a friend, a rival. Triggers: Portrayed (it takes the look of somebody), PortrayedDied (the one it shows dies).
//    Action_ShowPerson: the statue takes the look of somebody. Action_MakeStatue: a statue of somebody appears.
// The game has the same thing in one of its expansions; its class (CompStatue) is in the game itself, so this works without it. No Harmony.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using RimWorld;
using RimWorld.Planet;
using UnityEngine;
using Verse;
using Verse.AI;
using Verse.Grammar;

namespace __NS__
{
    [StaticConstructorOnStartup]
    public static class StudioPortraitHooks
    {
        static StudioPortraitHooks() { StudioBonds.Shown = t => t.TryGetComp<CompStudioPortrait>()?.Subject; StudioThingWhen.ShowsDead = t => t.TryGetComp<CompStudioPortrait>()?.ShowsDead == true; }
    }

    public enum StatueWho { Friend, Maker, Anyone, BestArtist, BestFighter, Oldest, Newest, LastDead, Leader }
    public enum StatuePose { Plain, Rest, Raised, Aiming, PointDown, Bust, Lying }
    public enum StatueLook { Front, Right, Left, Back, Any }

    public class CompProperties_StudioPortrait : CompProperties_Statue
    {
        public StatueWho who = StatueWho.Friend;
        public StatuePose pose = StatuePose.Plain;
        public StatueLook look = StatueLook.Front;
        public bool hat = true;                 // with what they wear on the head
        public bool choose = true;              // a button to choose who it shows
        public float height = 1f;               // how tall the person is, in cells
        public Vector2 feet = Vector2.zero;     // where the feet are, in cells from the middle of the picture
        public float lean = 0f;                 // degrees
        public ThingDef weapon;                 // the weapon of poses that need one, for somebody without any
        public bool sameWeapon = false;         // always that weapon, whatever they carry
        [MustTranslate] public string words;    // what its plaque tells ({0} = their name); empty = something about the pose
        public CompProperties_StudioPortrait() { compClass = typeof(CompStudioPortrait); canBeEnjoyedAsArt = true; }
        public override IEnumerable<string> ConfigErrors(ThingDef parentDef)
        {
            foreach (var e in base.ConfigErrors(parentDef)) yield return e;
            if (parentDef.drawerType == DrawerType.MapMeshOnly) yield return "a statue of somebody needs <drawerType>MapMeshAndRealTime</drawerType>, or the person is not drawn";
        }
    }

    public class CompStudioPortrait : CompStatue
    {
        const BindingFlags F = BindingFlags.Instance | BindingFlags.NonPublic;
        static readonly MethodInfo Snap = typeof(CompStatue).GetMethod("CreateSnapshotOfPawn", F), Init = typeof(CompStatue).GetMethod("InitFakePawn", F);
        static readonly FieldInfo Fake = typeof(CompStatue).GetField("fakePawn", F), Named = typeof(CompStatue).GetField("name", F), Seed = typeof(CompStatue).GetField("descriptionSeed", F), Author = typeof(CompArt).GetField("authorNameInt", F);
        /// <summary>The dolls of the statues: they are not people of the game.</summary>
        Pawn subject; ThingDef arm, armStuff; string subjectId; bool toldDead; int look = -1;
        Texture2D pic; Material mat; bool dirty = true; Color tint = Color.white; Material armMat; Thing armThing;

        public new CompProperties_StudioPortrait Props => (CompProperties_StudioPortrait)props;
        Pawn Doll => Fake?.GetValue(this) as Pawn;
        /// <summary>The person it shows, while the game remembers them.</summary>
        public Pawn Subject => subject;
        public string SubjectName => (Named?.GetValue(this) as Name)?.ToStringFull ?? "?";
        public bool ShowsDead => subject != null ? subject.Dead : toldDead;
        static bool Fits(Pawn p) => p?.story?.bodyType != null && p.RaceProps.Humanlike && p.genes != null && p.apparel != null && p.health != null;

        // ------------------------------------------------------------------------------------------------ who
        static IEnumerable<Pawn> Colony => PawnsFinder.AllMapsCaravansAndTravellingTransporters_Alive_FreeColonists.Where(Fits);
        static IEnumerable<Pawn> Dead() => Find.WorldPawns.AllPawnsDead.Concat(Find.Maps.SelectMany(m => m.listerThings.ThingsInGroup(ThingRequestGroup.Corpse)).OfType<Corpse>().Select(c => c.InnerPawn)).Concat(Find.Maps.SelectMany(m => m.listerThings.ThingsInGroup(ThingRequestGroup.Grave)).OfType<Building_Grave>().Where(g => g.HasCorpse).Select(g => g.Corpse.InnerPawn)).Where(p => p != null && p.Faction == Faction.OfPlayer && Fits(p)).Distinct();
        public static Pawn Pick(StatueWho who, Pawn maker)
        {
            var l = Colony.ToList(); Pawn r = null;
            switch (who)
            {
                case StatueWho.Maker: r = maker; break;
                case StatueWho.Friend: if (maker?.relations != null) l.Where(p => p != maker).TryRandomElementByWeight(p => Mathf.Max(1f, 12f + maker.relations.OpinionOf(p)) * (StudioBonds.Is(Bond.Lover, maker, p) ? 4f : 1f), out r); break;
                case StatueWho.BestArtist: r = l.Where(p => p.skills != null).OrderByDescending(p => p.skills.GetSkill(SkillDefOf.Artistic).Level).FirstOrDefault(); break;
                case StatueWho.BestFighter: r = l.Where(p => p.skills != null).OrderByDescending(p => Mathf.Max(p.skills.GetSkill(SkillDefOf.Shooting).Level, p.skills.GetSkill(SkillDefOf.Melee).Level)).FirstOrDefault(); break;
                case StatueWho.Oldest: r = l.OrderByDescending(p => p.ageTracker.AgeBiologicalTicks).FirstOrDefault(); break;
                case StatueWho.Newest: r = l.OrderBy(p => p.records?.GetValue(RecordDefOf.TimeAsColonistOrColonyAnimal) ?? 0f).FirstOrDefault(); break;
                case StatueWho.LastDead: r = Dead().OrderByDescending(p => p.Corpse?.timeOfDeath ?? -1).ThenByDescending(p => p.thingIDNumber).FirstOrDefault(); break;
                case StatueWho.Leader: r = Faction.OfPlayer.leader ?? l.Where(p => p.skills != null).OrderByDescending(p => p.skills.GetSkill(SkillDefOf.Social).Level).FirstOrDefault(); break;
            }
            return Fits(r) ? r : l.TryRandomElement(out var any) ? any : Fits(maker) ? maker : null;
        }
        static Pawn Famous() => Find.WorldPawns.GetPawnsBySituation(WorldPawnSituation.FactionLeader).Where(p => Fits(p) && p.Faction != null && !p.Faction.temporary && !p.Faction.Hidden).TryRandomElement(out var r) ? r : null;

        /// <summary>It takes the look of somebody.</summary>
        public bool Show(Pawn p, ArtGenerationContext source = ArtGenerationContext.Colony)
        {
            if (!Fits(p) || Snap == null || Init == null) { if (Snap == null || Init == null) Log.ErrorOnce("[Studio] this version of the game makes its statues in another way: the statue of somebody stays empty.", 7315501); return false; }
            try
            {
                Snap.Invoke(this, new object[] { p }); Init.Invoke(this, null); subject = p; subjectId = p.ThingID; toldDead = p.Dead; var w = p.equipment?.Primary; arm = Props.sameWeapon || w == null ? Props.weapon : w.def; armStuff = Props.sameWeapon || w == null ? null : w.Stuff;
                titleInt = null; if (CanShowArt) titleInt = GenerateTitle(source); Seed?.SetValue(this, Rand.Int); Redraw();
            }
            catch (Exception e) { Log.ErrorOnce("[Studio] a statue could not take the look of " + p.LabelShort + ": " + (e.InnerException ?? e), parent.thingIDNumber ^ 0x51A7); return false; }
            (parent as ThingWithComps)?.GetComp<CompEvents>()?.FireExternal(Trigger.Portrayed, p); return true;
        }
        public override void JustCreatedBy(Pawn pawn) { if (CanShowArt) Author?.SetValue(this, pawn.NameFullColored); Show(Pick(Props.who, pawn)); }
        public override void PostPostGeneratedForTrader(TraderKindDef trader, PlanetTile forTile, Faction forFaction) { Show(Famous() ?? Pick(StatueWho.Anyone, null), ArtGenerationContext.Outsider); }
        public override void PostSpawnSetup(bool respawningAfterLoad) { base.PostSpawnSetup(respawningAfterLoad); if (!respawningAfterLoad && Doll == null) Show((parent.Faction == Faction.OfPlayer ? null : Famous()) ?? Pick(Props.who, null)); }

        // the one it shows dies
        public override void CompTickRare() { base.CompTickRare(); Look(); }
        public override void CompTick() { base.CompTick(); if (parent.IsHashIntervalTick(250)) Look(); }
        void Look() { if (toldDead || subject == null || !subject.Dead) return; toldDead = true; (parent as ThingWithComps)?.GetComp<CompEvents>()?.FireExternal(Trigger.PortrayedDied, subject); }

        public override void PostExposeData()
        {
            base.PostExposeData(); Scribe_References.Look(ref subject, "studioSubject", true); Scribe_Values.Look(ref subjectId, "studioSubjectId"); Scribe_Values.Look(ref toldDead, "studioToldDead"); Scribe_Values.Look(ref look, "studioLook", -1);
            Scribe_Defs.Look(ref arm, "studioWeapon"); Scribe_Defs.Look(ref armStuff, "studioWeaponStuff"); if (Scribe.mode == LoadSaveMode.PostLoadInit) dirty = true;
        }

        // ------------------------------------------------------------------------------------------------ what is told
        protected override string GenerateTitle(ArtGenerationContext context)
        {
            string n = (Named?.GetValue(this) as Name)?.ToStringShort ?? "?"; if (ShowsDead) return Rand.Bool ? StudioSay.T("In memory of " + n, "En memoria de " + n) : StudioSay.T(n + " is still here", n + " sigue aquí");
            switch (Rand.Range(0, 5)) { case 0: return StudioSay.T(n + ", as they are", n + ", tal cual"); case 1: return StudioSay.T("A good day of " + n, "Un buen día de " + n); case 2: return StudioSay.T("Study of " + n, "Estudio de " + n); case 3: return StudioSay.T("The patience of " + n, "La paciencia de " + n); default: return n; }
        }
        public override TaggedString GenerateImageDescription()
        {
            string n = SubjectName; if (!Props.words.NullOrEmpty()) return Props.words.Replace("{0}", n); string w = arm?.label ?? StudioSay.T("empty hands", "manos vacías"), s;
            switch (Props.pose)
            {
                case StatuePose.Bust: s = StudioSay.T("Only the head and the shoulders of " + n + ". The rest was left for the imagination.", "Solo la cabeza y los hombros de " + n + ". Lo demás queda a la imaginación."); break;
                case StatuePose.Lying: s = StudioSay.T(n + " lies on the stone, asleep forever.", n + " yace sobre la piedra, durmiendo para siempre."); break;
                case StatuePose.Raised: s = StudioSay.T(n + " raises the " + w + " to the sky.", n + " levanta hacia el cielo: " + w + "."); break;
                case StatuePose.Aiming: s = StudioSay.T(n + " aims the " + w + " at somebody who is not there.", n + " apunta a alguien que no está: " + w + "."); break;
                case StatuePose.PointDown: s = StudioSay.T(n + " rests, with the " + w + " pointing to the ground.", n + " descansa. Hacia el suelo: " + w + "."); break;
                case StatuePose.Rest: s = StudioSay.T(n + " stands guard with the " + w + ".", n + " monta guardia: " + w + "."); break;
                default: s = StudioSay.T(n + " stands still, dressed as on any other day.", n + " espera de pie, con la ropa de cualquier día."); break;
            }
            return s + (ShowsDead ? " " + StudioSay.T("Somebody has left flowers.", "Alguien ha dejado flores.") : "");
        }
        public override string CompInspectStringExtra()
        {
            if (!Active) return null; string s = StudioSay.T("Shows", "Muestra a") + ": " + SubjectName + (ShowsDead ? " (" + StudioSay.T("dead", "ya no vive") + ")" : ""); if (!CanShowArt || titleInt.NullOrEmpty()) return s;
            return "Author".Translate() + ": " + AuthorName + "\n" + "Title".Translate() + ": " + Title + "\n" + s;
        }
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            foreach (var g in base.CompGetGizmosExtra()) yield return g; if (parent.Faction != Faction.OfPlayer) yield break;
            if (Props.choose) yield return new Command_Action { defaultLabel = StudioSay.T("Who it shows", "A quién muestra"), defaultDesc = StudioSay.T("Choose who the statue shows, as they look now: their clothes, their hair and their weapon.", "Elige a quién muestra la estatua, con el aspecto que tiene ahora: su ropa, su pelo y su arma."), icon = parent.def.uiIcon, action = () => Find.WindowStack.Add(new FloatMenu(Choices().DefaultIfEmpty(new FloatMenuOption(StudioSay.T("nobody", "nadie"), null)).ToList())) };
            yield return new Command_Action { defaultLabel = StudioSay.T("Turn it", "Girarla"), defaultDesc = StudioSay.T("The person looks to another side.", "La persona mira hacia otro lado."), icon = TexUI.RotRightTex, action = () => { look = (Side.AsInt + 1) % 4; Redraw(); } };
        }
        IEnumerable<FloatMenuOption> Choices()
        {
            foreach (var p in Colony.OrderBy(p => p.LabelShort)) { var q = p; yield return new FloatMenuOption(q.LabelShortCap, () => Show(q), q, Color.white); }
            foreach (var p in Dead().Take(40)) { var q = p; yield return new FloatMenuOption(q.LabelShortCap + " (" + StudioSay.T("dead", "ya no vive") + ")", () => Show(q)); }
        }

        // ------------------------------------------------------------------------------------------------ the drawing
        const float Room = 1.5f;       // half of the side of the picture of the person, in cells
        const float Tall = 1.35f;      // a person with a bit of hair, in cells
        const float Middle = 0.62f, Chest = 0.52f;   // from the feet up: the point the game draws a person at, and where a bust begins
        float foot = -Middle;          // where the feet are in the picture: measured
        public override bool DontDrawParent() => false;
        Rot4 Side { get { if (look >= 0) return new Rot4(look); switch (Props.look) { case StatueLook.Right: return Rot4.East; case StatueLook.Left: return Rot4.West; case StatueLook.Back: return Rot4.North; case StatueLook.Any: return new Rot4(Gen.HashCombineInt(parent.thingIDNumber, 77) & 3); default: return Rot4.South; } } }
        void Redraw() { dirty = true; armMat = null; }
        public override void Notify_ColorChanged() { base.Notify_ColorChanged(); Redraw(); }
        public override void PostDeSpawn(Map map, DestroyMode mode = DestroyMode.Vanish) { base.PostDeSpawn(map, mode); Free(); }
        void Free() { if (pic != null) { UnityEngine.Object.Destroy(pic); pic = null; } if (mat != null) { UnityEngine.Object.Destroy(mat); mat = null; } dirty = true; }

        /// <summary>The colour of the statue; null = the person keeps their own colours.</summary>
        Color? Paint => (parent as Building)?.PaintColorDef?.color ?? parent.Stuff?.stuffProps?.color;
        bool Ready(Pawn doll)
        {
            if (!dirty && pic != null) return true; dirty = false; int n = Props.height > 1.6f ? 512 : 256; var paint = Paint; tint = paint ?? Color.white;
            // of one material: everything that has a colour is drawn white first, so a black coat is not a black hole in the marble
            var r = doll.Drawer.renderer; r.SetStatue(null); r.SetStatuePaintColor(null);
            if (paint != null) { doll.story.skinColorOverride = Color.white; doll.story.HairColor = Color.white; foreach (var a in doll.apparel.WornApparel) if (a.TryGetComp<CompColorable>() != null) a.SetColor(Color.white, false); }
            r.SetAllGraphicsDirty(); r.EnsureGraphicsInitialized();
            var rt = RenderTexture.GetTemporary(n, n, 24, RenderTextureFormat.ARGB32); var was = RenderTexture.active; RenderTexture.active = rt; GL.Clear(true, true, Color.clear);
            Color32[] px;
            try
            {
                Find.PawnCacheRenderer.RenderPawn(doll, rt, Vector3.zero, 1f / Room, 0f, Side, true, Props.hat, true, false);
                if (pic == null || pic.width != n) { if (pic != null) UnityEngine.Object.Destroy(pic); pic = new Texture2D(n, n, TextureFormat.RGBA32, false) { filterMode = FilterMode.Bilinear, wrapMode = TextureWrapMode.Clamp, name = "Studio statue" }; }
                RenderTexture.active = rt; pic.ReadPixels(new Rect(0, 0, n, n), 0, 0); px = pic.GetPixels32();
            }
            finally { RenderTexture.active = was; RenderTexture.ReleaseTemporary(rt); }
            int low = n; for (int i = 0; i < px.Length && low == n; i++) if (px[i].a > 128) low = i / n; foot = low == n ? -Middle : (low / (float)n * 2f - 1f) * Room;
            // the colours of the cloth and the leather turn into light and dark of the same material
            if (paint != null) for (int i = 0; i < px.Length; i++) { var c = px[i]; if (c.a == 0) continue; int top = Math.Max(c.r, Math.Max(c.g, c.b)), l = (c.r * 54 + c.g * 183 + c.b * 19) >> 8; byte g = (byte)((top * 3 + l) >> 2); px[i] = new Color32(g, g, g, c.a); }
            pic.SetPixels32(px); pic.Apply(false); if (mat == null) mat = new Material(ShaderDatabase.Cutout) { name = "Studio statue" }; mat.mainTexture = pic; mat.color = tint; return true;
        }
        // from a height up: a flat piece with its part of the picture
        static readonly Dictionary<int, Mesh> cuts = new Dictionary<int, Mesh>();
        static Mesh From(float z0)
        {
            int k = Mathf.RoundToInt(z0 * 1000f); if (cuts.TryGetValue(k, out var m) && m != null) return m; float v = (z0 + Room) / (2f * Room);
            m = new Mesh { name = "Studio statue", vertices = new[] { new Vector3(-Room, 0f, z0), new Vector3(-Room, 0f, Room), new Vector3(Room, 0f, Room), new Vector3(Room, 0f, z0) }, uv = new[] { new Vector2(0f, v), new Vector2(0f, 1f), new Vector2(1f, 1f), new Vector2(1f, v) }, triangles = new[] { 0, 1, 2, 0, 2, 3 } };
            m.RecalculateNormals(); m.RecalculateBounds(); return cuts[k] = m;
        }

        public override void DrawAt(Vector3 drawPos, bool flip = false)
        {
            var doll = Doll; if (doll == null || !Ready(doll)) return; bool bust = Props.pose == StatuePose.Bust, lying = Props.pose == StatuePose.Lying; float s = Props.height / (bust ? Tall - Chest : lying ? Tall * 1.25f : Tall), bottom = bust ? foot + Chest : foot;
            var at = drawPos + new Vector3(Props.feet.x, 0.02f, Props.feet.y); var side = Side; var turn = Quaternion.AngleAxis(lying ? 90f : Props.lean, Vector3.up);
            var mid = lying ? at + new Vector3(-(foot + Tall * 0.5f) * s, 0f, 0.3f * s) : at - turn * new Vector3(0f, 0f, bottom * s);
            Graphics.DrawMesh(From(bust ? bottom : -Room), Matrix4x4.TRS(mid, turn, new Vector3(s, 1f, s)), mat, 0); if (!bust && !lying) DrawArm(mid + turn * new Vector3(0f, 0f, (foot + Middle) * s), turn, s, side);
        }
        void DrawArm(Vector3 mid, Quaternion turn, float s, Rot4 side)
        {
            if (Props.pose == StatuePose.Plain || arm == null) return; if (armThing == null || armThing.def != arm) { armThing = ThingMaker.MakeThing(arm, arm.MadeFromStuff ? armStuff ?? GenStuff.DefaultStuffFor(arm) : null); armMat = null; }
            var g = armThing.Graphic is Graphic_StackCount q ? q.SubGraphicForStackCount(1, arm) : armThing.Graphic; if (armMat == null) armMat = Paint == null ? g.MatSingle : g.GetColoredVersion(ShaderDatabase.Cutout, tint, tint).MatSingle;
            float aim; Vector3 o; bool left = side == Rot4.West, back = side == Rot4.North;
            switch (Props.pose)
            {
                case StatuePose.Raised: aim = left ? 340f : 20.5f; o = new Vector3(left ? -0.3f : 0.3f, 0f, 0.42f); break;
                case StatuePose.Aiming: aim = left ? 270f : 90f; o = new Vector3(left ? -0.42f : side == Rot4.East ? 0.42f : 0.26f, 0f, -0.08f); break;
                case StatuePose.PointDown: aim = 180f; o = new Vector3(left ? -0.24f : side == Rot4.East ? 0.24f : 0f, 0f, -0.2f); break;
                default: aim = left ? 217f : 143f; o = left ? new Vector3(-0.2f, 0f, -0.22f) : side == Rot4.East ? new Vector3(0.2f, 0f, -0.22f) : back ? new Vector3(0f, 0f, -0.11f) : new Vector3(0f, 0f, -0.22f); break;
            }
            // like the game holds it (PawnRenderUtility.DrawEquipmentAiming), in the size of the statue
            bool flipped = aim > 200f && aim < 345f; float a = flipped ? aim - 270f - arm.equippedAngleOffset : aim - 90f + arm.equippedAngleOffset; if (Props.pose == StatuePose.PointDown) a = arm.IsRangedWeapon ? 90f : 135f; if (Props.pose == StatuePose.Raised && arm.IsRangedWeapon) a = left ? 65f : -65f;
            o.y = back ? -0.01f : 0.01f; Graphics.DrawMesh(flipped ? MeshPool.plane10Flip : MeshPool.plane10, Matrix4x4.TRS(mid + turn * (o * s), turn * Quaternion.AngleAxis(a, Vector3.up), new Vector3(g.drawSize.x * s, 1f, g.drawSize.y * s)), armMat, 0);
        }
    }

    /// <summary>The statue of the rule takes the look of the target (use it on "somebody admires it", "made"...).</summary>
    public class Action_ShowPerson : EventAction
    {
        public override void Do(EventContext c, Thing t) { if (t is Pawn p) (c.self?.TryGetComp<CompStudioPortrait>())?.Show(p); }
    }

    /// <summary>A statue of the target appears near it, ready to be placed.</summary>
    public class Action_MakeStatue : EventAction
    {
        public ThingDef thing, stuff; public QualityCategory quality = QualityCategory.Good;
        public override void Do(EventContext c, Thing t)
        {
            var map = Runner.MapOf(t, c); var cell = Runner.CellOf(t, c); if (!(t is Pawn p) || map == null || thing == null) return;
            var s = ThingMaker.MakeThing(thing, thing.MadeFromStuff ? stuff ?? GenStuff.DefaultStuffFor(thing) : null); s.TryGetComp<CompQuality>()?.SetQuality(quality, ArtGenerationContext.Colony); s.SetFactionDirect(Faction.OfPlayer);
            if (s.TryGetComp<CompStudioPortrait>()?.Show(p) != true) { s.Destroy(); return; } GenPlace.TryPlaceThing(thing.Minifiable ? s.MakeMinified() : s, cell, map, ThingPlaceMode.Near);
        }
    }
}
