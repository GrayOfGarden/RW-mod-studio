// Studio Events: SCHOOL (plan 6, C1; makerschool.js). Lessons for children, adults, prisoners or anybody, in a place of any kind: a blackboard, a story fire, an altar, a yard.
//  - StudioLessonDef: what is practised while it lasts (a skill), how many hours it takes, who can learn it, who can teach it, what has to be known before, and what is
//    learnt at the end: experience, a passion, a trait, a power, a condition, a gene, more faith. And its rules ("When… do…"): LessonDone, for the person who learnt it.
//  - CompProperties_StudioSchool on a building: the class. At its hours it finds who can teach and who has something to learn, and they come. Buttons: class now, hours, teacher, lessons.
//  - a lesson with apprentice = true has no class: right click on a master, "be the apprentice of…". The apprentice goes with the master and learns while the master works.
// It needs no DLC. The school of Biotech (its desks, for children) goes on as always.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.AI;
using Verse.AI.Group;

namespace __NS__
{
    public enum LessonFor { Anyone, Children, Adults, Prisoners, Slaves }

    public class StudioLessonDef : Def
    {
        public SkillDef skill; public float xpPerHour = 500f;          // practised in the class
        public float hours = 9f;                                       // of class, to have learnt it
        public LessonFor who = LessonFor.Anyone; public float minAge = 3f, maxAge = 999f;
        public int teacherSkill = 4; public TraitDef teacherTrait; public bool alone;      // alone = nobody teaches: they study by themselves
        public StudioLessonDef after; public bool again; public bool apprentice;
        // what they have at the end
        public float xpEnd; public bool passion; public TraitDef trait; public int traitDegree; public TraitDef loses; public HediffDef gives; public AbilityDef ability; public GeneDef gene; public float certainty; public bool converts; public ThoughtDef thought;
        [MustTranslate] public string learnt;                          // the message ({PAWN})
        public override IEnumerable<string> ConfigErrors() { foreach (var e in base.ConfigErrors()) yield return e; if (apprentice && skill == null) yield return "an apprentice learns while the master works with a skill: it needs one"; if (hours <= 0f) yield return "a lesson takes some hours"; }
    }

    public class CompProperties_StudioSchool : CompProperties
    {
        public List<StudioLessonDef> lessons;                          // none = every lesson that is not for apprentices
        public int seats = 6; public float radius = 7f; public float speed = 1f;
        public int start = 9, end = 12, everyDays = 1; public bool auto = true, teaches;   // teaches = it teaches by itself (a machine): it needs no teacher
        public CompProperties_StudioSchool() { compClass = typeof(CompStudioSchool); }
    }

    public class CompStudioSchool : ThingComp
    {
        public int start, end, lastDay = -1; public bool auto = true; public Pawn chosen; List<StudioLessonDef> off = new List<StudioLessonDef>();
        public StudioLessonDef lesson; public Pawn teacher; public List<Pawn> pupils = new List<Pawn>(); List<IntVec3> places = new List<IntVec3>(); int began, until;
        public bool ready;                                             // the teacher is in place
        public CompProperties_StudioSchool Props => (CompProperties_StudioSchool)props;
        public bool Alone => Props.teaches || lesson != null && lesson.alone; public bool Works => parent.TryGetComp<CompPowerTrader>()?.PowerOn ?? true;
        public bool On => lesson != null; public bool Teaching => On && (Alone && Works || ready && teacher?.CurJobDef == StudioSchool.TeachJob);
        public IEnumerable<StudioLessonDef> All => Props.lessons.NullOrEmpty() ? DefDatabase<StudioLessonDef>.AllDefsListForReading.Where(l => !l.apprentice) : Props.lessons.Where(l => !l.apprentice);
        public override void Initialize(CompProperties p) { base.Initialize(p); start = Props.start; end = Props.end; auto = Props.auto; }
        public override void PostSpawnSetup(bool again) { base.PostSpawnSetup(again); StudioSchool.Places.Add(this); }
        public override void PostDeSpawn(Map map, DestroyMode mode = DestroyMode.Vanish) { Stop(); StudioSchool.Places.Remove(this); base.PostDeSpawn(map, mode); }
        public override void PostExposeData()
        {
            base.PostExposeData(); Scribe_Values.Look(ref start, "studioStart", 9); Scribe_Values.Look(ref end, "studioEnd", 12); Scribe_Values.Look(ref lastDay, "studioLastDay", -1); Scribe_Values.Look(ref auto, "studioAuto", true); Scribe_Values.Look(ref began, "studioBegan"); Scribe_Values.Look(ref until, "studioUntil");
            Scribe_References.Look(ref chosen, "studioChosen"); Scribe_References.Look(ref teacher, "studioTeacher"); Scribe_Defs.Look(ref lesson, "studioLesson"); Scribe_Collections.Look(ref off, "studioOff", LookMode.Def); Scribe_Collections.Look(ref pupils, "studioPupils", LookMode.Reference); Scribe_Collections.Look(ref places, "studioPlaces", LookMode.Value);
            if (Scribe.mode == LoadSaveMode.PostLoadInit) { off = off ?? new List<StudioLessonDef>(); off.RemoveAll(l => l == null); pupils = pupils ?? new List<Pawn>(); places = places ?? new List<IntVec3>(); if (pupils.Count != places.Count || pupils.Any(p => p == null)) { lesson = null; pupils.Clear(); places.Clear(); } }
        }

        // ---- where each one stands
        IntVec3 Front => parent.Rotation.FacingCell;
        public IntVec3 Desk { get { var r = parent.OccupiedRect(); var c = r.CenterCell; while (r.Contains(c)) c += Front; return c; } }
        List<IntVec3> Seats(Pawn of)
        {
            var map = parent.Map; var desk = Desk; var room = desk.GetRoom(map); var l = new List<IntVec3>(); var chairs = new List<IntVec3>();
            foreach (var c in GenRadial.RadialCellsAround(desk, Props.radius, false))
            {
                if (!c.InBounds(map) || !c.Standable(map) || c.GetRoom(map) != room || parent.OccupiedRect().Contains(c)) continue; var d = c - desk; int ahead = d.x * Front.x + d.z * Front.z; if (ahead < 1 || !GenSight.LineOfSight(c, desk, map, true)) continue;
                if (c.GetEdifice(map)?.def.building?.isSittable == true) chairs.Add(c); else if (ahead >= 2 && ((d.x + d.z) & 1) == 0) l.Add(c);
            }
            return chairs.Concat(l).Where(c => c != desk && of.CanReserveSittableOrSpot(c) && of.CanReach(c, PathEndMode.OnCell, Danger.Some)).ToList();
        }
        public IntVec3 SeatOf(Pawn p) { int i = pupils.IndexOf(p); return i >= 0 ? places[i] : IntVec3.Invalid; }

        // ---- the class
        public bool Start(StudioLessonDef what, bool byHand)
        {
            if (On || !parent.Spawned || !Works) return false; var map = parent.Map; var people = map.mapPawns.FreeColonistsAndPrisonersSpawned.Concat(map.mapPawns.SlavesOfColonySpawned).Distinct().ToList(); StudioLessonDef best = null; Pawn bestT = null; List<Pawn> bestP = null;
            foreach (var l in what != null ? new List<StudioLessonDef> { what } : All.Where(x => !off.Contains(x)).ToList())
            {
                Pawn t = null; if (!l.alone && !Props.teaches) { t = people.Where(p => (chosen == null || p == chosen) && StudioSchool.CanTeach(p, l) && StudioSchool.Free(p, byHand) && p.CanReach(Desk, PathEndMode.OnCell, Danger.Some)).OrderByDescending(p => StudioSchool.Skill(p, l)).FirstOrDefault(); if (t == null) continue; }
                var k = people.Where(p => p != t && StudioSchool.CanLearn(p, l) && StudioSchool.Free(p, byHand) && (!p.IsPrisonerOfColony || p.GetRoom() == Desk.GetRoom(map))).OrderByDescending(p => GameComponent_StudioSchool.Part(p, l)).Take(Props.seats).ToList();
                if (k.Count > (bestP?.Count ?? 0)) { best = l; bestT = t; bestP = k; }
            }
            if (best == null) return false; pupils.Clear(); places.Clear(); foreach (var p in bestP) { var s = Seats(p).FirstOrDefault(c => !places.Contains(c)); if (!s.IsValid || s == IntVec3.Zero) continue; pupils.Add(p); places.Add(s); }
            if (pupils.Count == 0) return false; lesson = best; teacher = bestT; ready = false; began = Find.TickManager.TicksGame; until = began + (byHand ? 3 : Mathf.Max(1, end - start)) * 2500;
            if (teacher != null) Send(teacher, StudioSchool.TeachJob, Desk); foreach (var p in pupils.ToList()) Send(p, StudioSchool.StudyJob, SeatOf(p)); Tell(Trigger.ClassStarts); return true;
        }
        void Send(Pawn p, JobDef j, IntVec3 at) { var k = JobMaker.MakeJob(j, parent, at); k.playerForced = false; p.jobs.StartJob(k, JobCondition.InterruptForced, null, false, true); }
        public void Stop() { if (!On) return; var l = lesson; var all = pupils.Concat(new[] { teacher }).Where(p => p != null).ToList(); Tell(Trigger.ClassEnds); lesson = null; ready = false; pupils.Clear(); places.Clear(); teacher = null; foreach (var p in all) if (p.Spawned && (p.CurJobDef == StudioSchool.TeachJob || p.CurJobDef == StudioSchool.StudyJob) && p.CurJob.targetA.Thing == parent) p.jobs.EndCurrentJob(JobCondition.Succeeded); }
        void Tell(Trigger on) => parent.GetComp<CompEvents>()?.FireExternal(on, teacher);
        public void Leave(Pawn p) { int i = pupils.IndexOf(p); if (i >= 0) { pupils.RemoveAt(i); places.RemoveAt(i); } }
        public void Step()
        {
            int now = Find.TickManager.TicksGame, day = GenLocalDate.DayOfYear(parent.Map) + GenLocalDate.Year(parent.Map) * 60, h = GenLocalDate.HourOfDay(parent.Map);
            if (!On) { if (auto && parent.Faction == Faction.OfPlayer && h >= start && h < end && day - lastDay >= Mathf.Max(1, Props.everyDays) && !parent.IsForbidden(Faction.OfPlayer) && Start(null, false)) { lastDay = day; until = now + (end - h) * 2500; } return; }
            for (int i = pupils.Count - 1; i >= 0; i--) if (pupils[i].CurJobDef != StudioSchool.StudyJob || pupils[i].CurJob.targetA.Thing != parent) Leave(pupils[i]);
            if (pupils.Count == 0 || now >= until || !Works || !Alone && (teacher == null || teacher.CurJobDef != StudioSchool.TeachJob) || !ready && !Alone && now - began > 5000) Stop();
        }

        // ---- what the player sees
        public override string CompInspectStringExtra()
        {
            if (On) return StudioSay.T("Class: ", "Clase: ") + lesson.label + (teacher != null ? StudioSay.T(", taught by ", ", la da ") + teacher.LabelShort : "") + " (" + pupils.Count + ")";
            if (!Desk.InBounds(parent.Map) || !Desk.Standable(parent.Map)) return StudioSay.T("There is no room in front of it: nobody can teach here", "No hay sitio delante: aquí nadie puede dar clase");
            return auto ? StudioSay.T("Class every day from ", "Clase cada día de ") + start + StudioSay.T(" to ", " a ") + end + " h" : StudioSay.T("Classes only when you say so", "Clases solo cuando tú digas");
        }
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            if (parent.Faction != Faction.OfPlayer) yield break; var icon = parent.def.uiIcon ?? BaseContent.BadTex; void Menu(List<FloatMenuOption> l) { if (l.Count == 0) l.Add(new FloatMenuOption(StudioSay.T("nothing", "nada"), null)); Find.WindowStack.Add(new FloatMenu(l)); }
            if (On) yield return new Command_Action { defaultLabel = StudioSay.T("End the class", "Acabar la clase"), defaultDesc = StudioSay.T("Everybody goes back to what they were doing.", "Cada uno vuelve a lo suyo."), icon = icon, action = Stop };
            else yield return new Command_Action { defaultLabel = StudioSay.T("Class now", "Clase ahora"), defaultDesc = StudioSay.T("Choose the lesson: whoever can teach it and whoever can learn it come now, for three hours.", "Elige la lección: quien puede darla y quien puede aprenderla vienen ahora, durante tres horas."), icon = icon, action = () => Menu(All.Select(l => new FloatMenuOption(l.LabelCap + " (" + parent.Map.mapPawns.FreeColonistsAndPrisonersSpawned.Count(p => StudioSchool.CanLearn(p, l)) + StudioSay.T(" can learn it)", " pueden aprenderla)"), () => { if (!Start(l, true)) Messages.Message(StudioSay.T("There is nobody free to teach it, or nobody to learn it.", "No hay nadie libre que la dé, o nadie que la aprenda."), parent, MessageTypeDefOf.RejectInput, false); })).ToList()) };
            yield return new Command_Toggle { defaultLabel = StudioSay.T("Every day", "Cada día"), defaultDesc = StudioSay.T("Classes start by themselves at their hour.", "Las clases empiezan solas a su hora."), icon = icon, isActive = () => auto, toggleAction = () => auto = !auto };
            yield return new Command_Action { defaultLabel = start + " - " + end + " h", defaultDesc = StudioSay.T("The hours of class.", "Las horas de clase."), icon = icon, action = () => Menu(new[] { 6, 8, 9, 10, 12, 14, 16, 18, 20 }.SelectMany(a => new[] { 2, 3, 5 }.Where(n => a + n <= 24).Select(n => new FloatMenuOption((start == a && end == a + n ? "✓ " : "") + a + " - " + (a + n) + " h", () => { start = a; end = a + n; }))).ToList()) };
            yield return new Command_Action { defaultLabel = StudioSay.T("Teacher: ", "Maestro: ") + (chosen?.LabelShort ?? StudioSay.T("the best", "el mejor")), defaultDesc = StudioSay.T("Who gives the classes here.", "Quién da las clases aquí."), icon = icon, action = () => Menu(new[] { new FloatMenuOption(StudioSay.T("the best one who is free", "el mejor que esté libre"), () => chosen = null) }.Concat(parent.Map.mapPawns.FreeColonistsSpawned.Where(p => All.Any(l => StudioSchool.CanTeach(p, l))).Select(p => new FloatMenuOption(p.LabelShort, () => chosen = p))).ToList()) };
            yield return new Command_Action { defaultLabel = StudioSay.T("Lessons", "Lecciones"), defaultDesc = StudioSay.T("Which ones are given here every day, and how each person is doing.", "Cuáles se dan aquí cada día, y cómo va cada uno."), icon = icon, action = () => Menu(All.Select(l => new FloatMenuOption((off.Contains(l) ? "✗ " : "✓ ") + l.LabelCap + StudioSchool.Who(l, parent.Map), () => { if (!off.Remove(l)) off.Add(l); })).ToList()) };
        }
    }

    /// <summary>While it is being placed: the cell of the teacher, and the ones where the others stand.</summary>
    public class PlaceWorker_StudioSchool : PlaceWorker
    {
        public override void DrawGhost(ThingDef def, IntVec3 center, Rot4 rot, Color col, Thing thing = null)
        {
            var map = Find.CurrentMap; var r = GenAdj.OccupiedRect(center, rot, def.size); var d = r.CenterCell; while (r.Contains(d)) d += rot.FacingCell; var x = def.GetCompProperties<CompProperties_StudioSchool>(); if (x == null || !d.InBounds(map)) return; var f = rot.FacingCell;
            GenDraw.DrawFieldEdges(new List<IntVec3> { d }, Color.yellow); GenDraw.DrawFieldEdges(GenRadial.RadialCellsAround(d, x.radius, false).Where(c => c.InBounds(map) && c.Standable(map) && c.GetRoom(map) == d.GetRoom(map) && (c - d).x * f.x + (c - d).z * f.z >= 1).ToList(), Color.white);
        }
    }

    public class JobDriver_StudioTeach : JobDriver
    {
        CompStudioSchool C => TargetThingA?.TryGetComp<CompStudioSchool>();
        public override bool TryMakePreToilReservations(bool errorOnFailed) => pawn.ReserveSittableOrSpot(job.targetB.Cell, job, errorOnFailed);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedNullOrForbidden(TargetIndex.A); this.FailOn(() => C == null || C.teacher != pawn || PawnUtility.WillSoonHaveBasicNeed(pawn, -0.05f)); yield return Toils_Goto.GotoCell(TargetIndex.B, PathEndMode.OnCell);
            var t = ToilMaker.MakeToil("StudioTeach"); t.defaultCompleteMode = ToilCompleteMode.Never; t.handlingFacing = true; t.socialMode = RandomSocialMode.Off; t.activeSkill = () => SkillDefOf.Social;
            t.tickIntervalAction = d =>
            {
                var c = C; c.ready = true; pawn.GainComfortFromCellIfPossible(d); var who = c.pupils.Count > 0 ? c.pupils[Find.TickManager.TicksGame / 600 % c.pupils.Count] : null; if (who != null) pawn.rotationTracker.FaceCell(who.Position); pawn.skills?.Learn(SkillDefOf.Social, 0.06f * d);
                if (pawn.IsHashIntervalTick(600, d)) MoteMaker.MakeSpeechBubble(pawn, c.parent.def.uiIcon ?? BaseContent.BadTex);
            };
            t.AddFinishAction(() => { var c = C; if (c != null && c.teacher == pawn) c.ready = false; }); yield return t;
        }
    }

    public class JobDriver_StudioStudy : JobDriver
    {
        CompStudioSchool C => TargetThingA?.TryGetComp<CompStudioSchool>();
        public override bool TryMakePreToilReservations(bool errorOnFailed) => pawn.ReserveSittableOrSpot(job.targetB.Cell, job, errorOnFailed);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedNullOrForbidden(TargetIndex.A); this.FailOn(() => C == null || !C.pupils.Contains(pawn) || PawnUtility.WillSoonHaveBasicNeed(pawn, -0.05f)); yield return Toils_Goto.GotoCell(TargetIndex.B, PathEndMode.OnCell);
            var t = ToilMaker.MakeToil("StudioStudy"); t.defaultCompleteMode = ToilCompleteMode.Never; t.handlingFacing = true; t.socialMode = RandomSocialMode.Off; t.activeSkill = () => C?.lesson?.skill;
            t.tickIntervalAction = d =>
            {
                var c = C; pawn.GainComfortFromCellIfPossible(d); pawn.rotationTracker.FaceTarget(TargetThingA); if (!c.Teaching) return; float f = c.Props.speed * (c.Props.teaches ? 1f : c.lesson.alone ? 0.7f : StudioSchool.Good(c.teacher, c.lesson));
                if (StudioSchool.Study(pawn, c.lesson, d, f, c.parent) && !c.lesson.again) { c.Leave(pawn); EndJobWith(JobCondition.Succeeded); }
            };
            yield return t;
        }
        public override string GetReport() => C?.lesson == null ? base.GetReport() : StudioSay.T("in class: ", "en clase: ") + C.lesson.label + " (" + GameComponent_StudioSchool.Part(pawn, C.lesson).ToStringPercent() + ")";
    }

    /// <summary>The apprentice goes with the master, and learns while the master works.</summary>
    public class JobDriver_StudioAssist : JobDriver
    {
        Pawn Master => job.targetA.Pawn; int idle;
        public override bool TryMakePreToilReservations(bool errorOnFailed) => true;
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedOrNull(TargetIndex.A); var t = ToilMaker.MakeToil("StudioAssist"); t.defaultCompleteMode = ToilCompleteMode.Never; t.handlingFacing = true; t.activeSkill = () => GameComponent_StudioSchool.It?.LessonOf(pawn)?.skill;
            t.tickIntervalAction = d =>
            {
                var g = GameComponent_StudioSchool.It; var l = g?.LessonOf(pawn); var m = Master; if (l == null || g.MasterOf(pawn) != m || m.Downed || !m.Awake() || PawnUtility.WillSoonHaveBasicNeed(pawn, -0.05f)) { EndJobWith(JobCondition.Succeeded); return; }
                bool near = pawn.Position.InHorDistOf(m.Position, 3.9f) && GenSight.LineOfSight(pawn.Position, m.Position, pawn.Map, true); if (!near) { if (!pawn.pather.Moving && pawn.CanReach(m, PathEndMode.Touch, Danger.Some)) pawn.pather.StartPath(m, PathEndMode.Touch); else if (!pawn.pather.Moving) EndJobWith(JobCondition.Incompletable); }
                else { if (pawn.pather.Moving && pawn.Position.InHorDistOf(m.Position, 2.4f)) pawn.pather.StopDead(); pawn.rotationTracker.FaceTarget(m); }
                if (!StudioSchool.Works(m, l)) { idle += d; if (idle > 600) EndJobWith(JobCondition.Succeeded); return; } idle = 0; if (near && StudioSchool.Study(pawn, l, d, StudioSchool.Good(m, l), m) && !l.again) { g.EndApprentice(pawn); EndJobWith(JobCondition.Succeeded); }
            };
            yield return t;
        }
    }

    public class JobGiver_StudioAssist : ThinkNode_JobGiver
    {
        protected override Job TryGiveJob(Pawn p)
        {
            var g = GameComponent_StudioSchool.It; var l = g?.LessonOf(p); if (l == null || p.Drafted) return null; var m = g.MasterOf(p); if (m == null || !m.Spawned || m.Map != p.Map || !StudioSchool.Works(m, l) || PawnUtility.WillSoonHaveBasicNeed(p, 0f) || p.timetable != null && !p.timetable.CurrentAssignment.allowJoy && p.timetable.CurrentAssignment == TimeAssignmentDefOf.Sleep) return null;
            return p.CanReach(m, PathEndMode.Touch, Danger.Some) ? JobMaker.MakeJob(StudioSchool.AssistJob, m) : null;
        }
    }

    public class FloatMenuOptionProvider_StudioApprentice : FloatMenuOptionProvider
    {
        protected override bool Drafted => false; protected override bool Undrafted => true; protected override bool Multiselect => false;
        public override IEnumerable<FloatMenuOption> GetOptionsFor(Pawn clicked, FloatMenuContext context)
        {
            var me = context.FirstSelectedPawn; var g = GameComponent_StudioSchool.It; if (me == null || clicked == me || g == null || clicked.Faction != me.Faction || !clicked.RaceProps.Humanlike) yield break;
            if (g.MasterOf(me) == clicked) yield return new FloatMenuOption(StudioSay.T("Stop being the apprentice of ", "Dejar de ser aprendiz de ") + clicked.LabelShort, () => g.EndApprentice(me));
            foreach (var l in DefDatabase<StudioLessonDef>.AllDefsListForReading.Where(x => x.apprentice))
            {
                if (g.MasterOf(me) == clicked && g.LessonOf(me) == l || !StudioSchool.CanLearn(me, l)) continue; string t = StudioSay.T("Be the apprentice of ", "Ser aprendiz de ") + clicked.LabelShort + ": " + l.label; var x2 = l;
                yield return StudioSchool.CanTeach(clicked, l) ? new FloatMenuOption(t, () => g.SetApprentice(me, clicked, x2)) : new FloatMenuOption(t + StudioSay.T(" (needs ", " (necesita ") + l.skill?.label + " " + l.teacherSkill + ")", null);
            }
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioSchool
    {
        public static readonly List<CompStudioSchool> Places = new List<CompStudioSchool>(); public static JobDef TeachJob, StudyJob, AssistJob;
        static StudioSchool()
        {
            JobDef J(Type t) => DefDatabase<JobDef>.AllDefsListForReading.FirstOrDefault(j => j.driverClass == t); TeachJob = J(typeof(JobDriver_StudioTeach)); StudyJob = J(typeof(JobDriver_StudioStudy)); AssistJob = J(typeof(JobDriver_StudioAssist));
            LessonHook.knows = (p, n) => DefDatabase<StudioLessonDef>.GetNamedSilentFail(n) is StudioLessonDef l && GameComponent_StudioSchool.Knows(p, l); LessonHook.study = (p, n, h) => { if (DefDatabase<StudioLessonDef>.GetNamedSilentFail(n) is StudioLessonDef l && !GameComponent_StudioSchool.Knows(p, l)) GameComponent_StudioSchool.It?.Add(p, l, h / l.hours, null); }; LessonHook.inClass = t => t.TryGetComp<CompStudioSchool>()?.On ?? false;
        }
        public static int Skill(Pawn p, StudioLessonDef l) => l.skill == null ? p.skills?.GetSkill(SkillDefOf.Social)?.Level ?? 0 : p.skills?.GetSkill(l.skill)?.Level ?? 0;
        public static float Good(Pawn p, StudioLessonDef l) => p == null ? 0.7f : 0.6f + 0.04f * Skill(p, l) + 0.02f * (p.skills?.GetSkill(SkillDefOf.Social)?.Level ?? 0);
        public static bool CanTeach(Pawn p, StudioLessonDef l) => p.IsColonist && !p.IsSlave && !p.DevelopmentalStage.Juvenile() && p.skills != null && !(l.skill != null && p.skills.GetSkill(l.skill).TotallyDisabled) && Skill(p, l) >= l.teacherSkill && p.health.capacities.CapableOf(PawnCapacityDefOf.Talking) && (l.teacherTrait == null || p.story?.traits?.HasTrait(l.teacherTrait) == true);
        public static bool CanLearn(Pawn p, StudioLessonDef l)
        {
            if (!p.RaceProps.Humanlike || p.skills == null || p.ageTracker.AgeBiologicalYearsFloat < l.minAge || p.ageTracker.AgeBiologicalYearsFloat > l.maxAge || p.DevelopmentalStage.Baby() || l.skill != null && p.skills.GetSkill(l.skill).PermanentlyDisabled || !l.again && GameComponent_StudioSchool.Knows(p, l) || l.after != null && !GameComponent_StudioSchool.Knows(p, l.after)) return false;
            switch (l.who) { case LessonFor.Children: return p.DevelopmentalStage.Juvenile() && !p.IsPrisoner; case LessonFor.Adults: return !p.DevelopmentalStage.Juvenile() && !p.IsPrisoner && !p.IsSlave; case LessonFor.Prisoners: return p.IsPrisonerOfColony; case LessonFor.Slaves: return p.IsSlaveOfColony; default: return !p.IsPrisoner; }
        }
        /// <summary>Nothing more important to do now.</summary>
        public static bool Free(Pawn p, bool byHand)
        {
            if (!p.Spawned || p.Downed || p.Drafted || p.InMentalState || p.GetLord() != null || p.IsBurning() || !p.health.capacities.CapableOf(PawnCapacityDefOf.Moving) || PawnUtility.WillSoonHaveBasicNeed(p, 0f) || p.health.HasHediffsNeedingTend() || HealthAIUtility.ShouldSeekMedicalRest(p)) return false; if (byHand) return true;
            if (!p.Awake() || p.timetable != null && p.timetable.CurrentAssignment == TimeAssignmentDefOf.Sleep) return false; var j = p.CurJob; return j == null || !j.playerForced && j.def != JobDefOf.TendPatient && j.def != JobDefOf.BeatFire && j.def != JobDefOf.Rescue && j.def != JobDefOf.LayDown && j.def != JobDefOf.Ingest && j.def != JobDefOf.DoBill;
        }
        public static bool Works(Pawn m, StudioLessonDef l) => m.Awake() && !m.pather.MovingNow && m.jobs?.curDriver?.ActiveSkill == l.skill;
        /// <summary>Practice of a skill. A child who is too young to work with it keeps what they learn for later (the game would throw it away).</summary>
        public static void Practise(Pawn p, SkillDef d, float xp, bool end = false)
        {
            var s = p.skills.GetSkill(d); if (!s.TotallyDisabled) { s.Learn(xp, end, end); return; } if (s.PermanentlyDisabled) return;
            s.xpSinceLastLevel += end ? xp : xp * s.LearnRateFactor(); while (s.levelInt < 20 && s.xpSinceLastLevel >= s.XpRequiredForLevelUp) { s.xpSinceLastLevel -= s.XpRequiredForLevelUp; s.levelInt++; }
        }
        /// <summary>A little more of a lesson. True when it has just been learnt.</summary>
        public static bool Study(Pawn p, StudioLessonDef l, int ticks, float good, Thing where) { if (l.skill != null) Practise(p, l.skill, l.xpPerHour * good * ticks / 2500f); return GameComponent_StudioSchool.It.Add(p, l, ticks / 2500f * good / l.hours, where); }
        public static string Who(StudioLessonDef l, Map map) { var s = map.mapPawns.FreeColonistsAndPrisonersSpawned.Where(p => GameComponent_StudioSchool.Knows(p, l) || GameComponent_StudioSchool.Part(p, l) > 0f).Select(p => p.LabelShort + " " + (GameComponent_StudioSchool.Knows(p, l) ? "✓" : GameComponent_StudioSchool.Part(p, l).ToStringPercent())).ToList(); return s.Count == 0 ? "" : " (" + s.Take(8).ToCommaList() + ")"; }
        public static void Finish(Pawn p, StudioLessonDef l, Thing where)
        {
            if (l.skill != null && l.xpEnd > 0f) Practise(p, l.skill, l.xpEnd, true); if (l.passion && l.skill != null) { var s = p.skills.GetSkill(l.skill); if (s.passion < Passion.Major) s.passion = s.passion + 1; }
            if (l.loses != null && p.story?.traits?.GetTrait(l.loses) is Trait old) p.story.traits.RemoveTrait(old); if (l.trait != null && p.story?.traits != null && !p.story.traits.HasTrait(l.trait, l.traitDegree)) { if (p.story.traits.GetTrait(l.trait) is Trait same) p.story.traits.RemoveTrait(same); p.story.traits.GainTrait(new Trait(l.trait, l.traitDegree, true), true); }
            if (l.gives != null) p.health.GetOrAddHediff(l.gives); if (l.ability != null) p.abilities?.GainAbility(l.ability); if (l.gene != null && p.genes != null && !p.genes.HasActiveGene(l.gene)) p.genes.AddGene(l.gene, true); if (l.thought != null) p.needs?.mood?.thoughts?.memories?.TryGainMemory(l.thought, where as Pawn ?? (where as ThingWithComps)?.GetComp<CompStudioSchool>()?.teacher);
            if (ModsConfig.IdeologyActive && p.ideo != null) { var mine = Faction.OfPlayer.ideos?.PrimaryIdeo; if (l.converts && mine != null && p.Ideo != mine) p.ideo.SetIdeo(mine); if (l.certainty != 0f) p.ideo.OffsetCertainty(l.certainty); }
            Messages.Message(l.learnt.NullOrEmpty() ? p.LabelShort + StudioSay.T(" has learnt: ", " ha aprendido: ") + l.label : l.learnt.Replace("{PAWN}", p.LabelShort), p, MessageTypeDefOf.PositiveEvent, false);
            var rules = l.GetModExtension<ModExtension_Events>()?.rules; if (rules != null) Runner.Fire(rules, new RuleState(), Trigger.LessonDone, new EventContext { self = p, holder = p, other = where, map = p.MapHeld, cell = p.PositionHeld }); StudioPeople.Tell(p, Trigger.LessonDone, where);
        }
    }

    /// <summary>Action: some hours of a lesson, all at once (1000 = they know it now).</summary>
    public class Action_Lesson : EventAction
    {
        public StudioLessonDef lesson; public float hours = 1000f;
        public override void Do(EventContext c, Thing t) { if (t is Pawn p && lesson != null && p.skills != null && !GameComponent_StudioSchool.Knows(p, lesson)) GameComponent_StudioSchool.It?.Add(p, lesson, hours / lesson.hours, c.self); }
    }

    /// <summary>Who knows what, how far each one is, and whose apprentice each one is.</summary>
    public class GameComponent_StudioSchool : GameComponent
    {
        public static GameComponent_StudioSchool It => Current.Game?.GetComponent<GameComponent_StudioSchool>();
        Dictionary<string, float> part = new Dictionary<string, float>(); List<Pawn> pupils = new List<Pawn>(), masters = new List<Pawn>(); List<StudioLessonDef> what = new List<StudioLessonDef>();
        public GameComponent_StudioSchool(Game game) { StudioSchool.Places.Clear(); }
        static string Key(Pawn p, StudioLessonDef l) => p.ThingID + "|" + l.defName;
        public static float Part(Pawn p, StudioLessonDef l) => It != null && It.part.TryGetValue(Key(p, l), out float f) ? Mathf.Min(1f, f) : 0f;
        public static bool Knows(Pawn p, StudioLessonDef l) => It != null && It.part.TryGetValue(Key(p, l), out float f) && f >= 1f;
        public bool Add(Pawn p, StudioLessonDef l, float f, Thing where) { string k = Key(p, l); part.TryGetValue(k, out float a); if (a >= 1f && !l.again) return false; if (a >= 1f) a = 0f; part[k] = a + f; if (a + f < 1f) return false; part[k] = 1f; StudioSchool.Finish(p, l, where); return true; }
        public Pawn MasterOf(Pawn p) { int i = pupils.IndexOf(p); return i < 0 ? null : masters[i]; }
        public StudioLessonDef LessonOf(Pawn p) { int i = pupils.IndexOf(p); return i < 0 ? null : what[i]; }
        public void EndApprentice(Pawn p) { int i = pupils.IndexOf(p); if (i < 0) return; pupils.RemoveAt(i); masters.RemoveAt(i); what.RemoveAt(i); }
        public void SetApprentice(Pawn p, Pawn m, StudioLessonDef l) { EndApprentice(p); EndApprentice(m); pupils.Add(p); masters.Add(m); what.Add(l); Messages.Message(p.LabelShort + StudioSay.T(" is now the apprentice of ", " es ahora aprendiz de ") + m.LabelShort + ": " + l.label, p, MessageTypeDefOf.NeutralEvent, false); }
        public override void GameComponentTick() { if (Find.TickManager.TicksGame % 60 != 0) return; for (int i = StudioSchool.Places.Count - 1; i >= 0; i--) if (StudioSchool.Places[i].parent.Spawned) StudioSchool.Places[i].Step(); }
        public override void ExposeData()
        {
            base.ExposeData(); Scribe_Collections.Look(ref part, "studioLessons", LookMode.Value, LookMode.Value); Scribe_Collections.Look(ref pupils, "studioApprentices", LookMode.Reference); Scribe_Collections.Look(ref masters, "studioMasters", LookMode.Reference); Scribe_Collections.Look(ref what, "studioWhat", LookMode.Def);
            if (Scribe.mode != LoadSaveMode.PostLoadInit) return; part = part ?? new Dictionary<string, float>(); pupils = pupils ?? new List<Pawn>(); masters = masters ?? new List<Pawn>(); what = what ?? new List<StudioLessonDef>(); if (pupils.Count != masters.Count || pupils.Count != what.Count) { pupils.Clear(); masters.Clear(); what.Clear(); }
            for (int i = pupils.Count - 1; i >= 0; i--) if (pupils[i] == null || masters[i] == null || what[i] == null) { pupils.RemoveAt(i); masters.RemoveAt(i); what.RemoveAt(i); }
        }
    }
}
