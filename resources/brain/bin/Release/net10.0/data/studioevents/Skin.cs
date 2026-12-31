// Marks on the skin that come with a gene, a hediff or a trait (stripes, scales, a whole painted body...): drawn like the game draws
// tattoos, cut to the body or the head of each person whatever its shape, but in their own colours.
//   <li><nodeClass>NS.PawnRenderNode_StudioSkinBody</nodeClass><texPath>...</texPath><parentTagDef>Body</parentTagDef>...</li>
//   <li><nodeClass>NS.PawnRenderNode_StudioSkinHead</nodeClass><texPath>...</texPath><parentTagDef>Head</parentTagDef>...</li>
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using UnityEngine;
using Verse;

namespace __NS__
{
    public abstract class PawnRenderNode_StudioSkin : PawnRenderNode
    {
        protected PawnRenderNode_StudioSkin(Pawn pawn, PawnRenderNodeProperties props, PawnRenderTree tree) : base(pawn, props, tree) { }
        protected abstract string SkinOf(Pawn pawn);          // the picture of the body or the head the marks lie on
        public override Graphic GraphicFor(Pawn pawn)
        {
            string tex = TexPathFor(pawn), skin = pawn.story == null ? null : SkinOf(pawn);
            return tex.NullOrEmpty() || skin.NullOrEmpty() ? null : GraphicDatabase.Get<Graphic_Multi>(tex, ShaderDatabase.CutoutSkinOverlay, Vector2.one, ColorFor(pawn), Color.white, null, skin);
        }
    }

    public class PawnRenderNode_StudioSkinBody : PawnRenderNode_StudioSkin
    {
        public PawnRenderNode_StudioSkinBody(Pawn pawn, PawnRenderNodeProperties props, PawnRenderTree tree) : base(pawn, props, tree) { }
        protected override string SkinOf(Pawn pawn) => pawn.story.bodyType?.bodyNakedGraphicPath;
        public override GraphicMeshSet MeshSetFor(Pawn pawn) => HumanlikeMeshPoolUtility.GetHumanlikeBodySetForPawn(pawn);
    }

    public class PawnRenderNode_StudioSkinHead : PawnRenderNode_StudioSkin
    {
        public PawnRenderNode_StudioSkinHead(Pawn pawn, PawnRenderNodeProperties props, PawnRenderTree tree) : base(pawn, props, tree) { }
        protected override string SkinOf(Pawn pawn) => pawn.story.headType?.graphicPath;
        public override GraphicMeshSet MeshSetFor(Pawn pawn) => pawn.story?.headType == null ? null : HumanlikeMeshPoolUtility.GetHumanlikeHeadSetForPawn(pawn);
    }
}
