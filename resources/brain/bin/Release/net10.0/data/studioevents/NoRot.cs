// Studio Events: A BODY THAT DOES NOT ROT, like a mechanoid's.
// The game gives rot to the body of everything that counts as an animal, and it makes those bodies in its code, where no XML reaches. A race that
// carries ModExtension_StudioNoRot has it switched off: never rotten, no smell, no bile, always good to butcher. Like any thing left lying around it
// still wears away outdoors, faster in the rain, and not at all inside a closed room with a roof.
// The rotting part stays there, switched off, because several places of the game ask a body for it without looking whether it has one.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using RimWorld;
using Verse;

namespace __NS__
{
    /// <summary>On a race: what is left when it dies does not rot.</summary>
    public class ModExtension_StudioNoRot : DefModExtension { }

    public class CompStudioNoRot : CompRottable
    {
        public CompStudioNoRot() { disabled = true; }
        public override void PostExposeData() { base.PostExposeData(); disabled = true; }   // also the bodies of a game saved before
        public override void PostSpawnSetup(bool respawningAfterLoad) { base.PostSpawnSetup(respawningAfterLoad); Clean(); }
        public override void CompTickRare() { Clean(); }
        // toxic fallout, some illnesses and old ruins push a body forward by hand
        void Clean() { if (RotProgress > 0f) RotProgress = 0f; }
    }

    [StaticConstructorOnStartup]
    public static class StudioNoRotStartup
    {
        static StudioNoRotStartup()
        {
            foreach (var race in DefDatabase<ThingDef>.AllDefsListForReading)
            {
                if (race.race == null || !race.HasModExtension<ModExtension_StudioNoRot>()) continue;
                var body = race.race.corpseDef; if (body == null || body.comps == null) continue;
                if (body.race != race.race) { Log.Warning("[Studio Events] " + race.defName + " uses the body of another race (linkedCorpseKind): whether it rots is decided there"); continue; }
                foreach (var c in body.comps) if (c is CompProperties_Rottable rot && rot.compClass == typeof(CompRottable)) rot.compClass = typeof(CompStudioNoRot);
            }
        }
    }
}
