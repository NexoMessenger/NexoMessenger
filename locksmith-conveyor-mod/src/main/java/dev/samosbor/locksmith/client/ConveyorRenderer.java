package dev.samosbor.locksmith.client;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import dev.samosbor.locksmith.block.ConveyorBlock;
import dev.samosbor.locksmith.blockentity.ConveyorBlockEntity;
import dev.samosbor.locksmith.registry.ModBlocks;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.blockentity.BlockEntityRenderer;
import net.minecraft.client.renderer.blockentity.BlockEntityRendererProvider;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;

/** Client interpolation is based on render partial ticks, not 20 visual updates per second. */
public final class ConveyorRenderer implements BlockEntityRenderer<ConveyorBlockEntity> {
    public ConveyorRenderer(BlockEntityRendererProvider.Context context) { }
    private static void cube(PoseStack p, MultiBufferSource buffer, int light, int overlay, Block block,
                             float x,float y,float z,float sx,float sy,float sz) {
        p.pushPose(); p.translate(x,y,z); p.scale(sx,sy,sz);
        Minecraft.getInstance().getBlockRenderer().renderSingleBlock(block.defaultBlockState(),p,buffer,light,overlay);
        p.popPose();
    }
    @Override public void render(ConveyorBlockEntity be, float partial, PoseStack p, MultiBufferSource buffer, int light, int overlay) {
        if (be.getLevel()==null) return;
        p.pushPose();
        p.translate(.5,0,.5); p.mulPose(Axis.YP.rotationDegrees(-be.getBlockState().getValue(ConveyorBlock.FACING).toYRot())); p.translate(-.5,0,-.5);
        boolean intake=be.getBlockState().is(ModBlocks.INTAKE.get());
        float progress=be.visualProgress(partial);
        if (!be.isEmpty()) {
            // Crate is an illustration of the real saved item stored in this block.
            float z=.23f+progress;
            cube(p,buffer,light,overlay,Blocks.BARREL,.29f,.52f,z,.42f,.34f,.42f);
            cube(p,buffer,light,overlay,Blocks.SMOOTH_SANDSTONE,.455f,.865f,z,.07f,.008f,.42f);
            if (!intake) {
                float phase=(float)((be.getLevel().getGameTime()+partial)*.035 % .24);
                for (int n=0;n<5;n++) {
                    float stripe=n*.24f+phase;
                    if (stripe<.96f) cube(p,buffer,light,overlay,Blocks.LIGHT_GRAY_CONCRETE,.12f,.503f,stripe,.76f,.012f,.025f);
                }
            }
        }
        if (intake) {
            // Six 3D strips, articulated as small segments; only centre strips flex when the crate exits.
            float phase=be.isEmpty()?0f: Math.max(0,1-Math.abs(progress-.60f)/.36f);
            phase=phase*phase*(3-2*phase);
            for (int strip=0;strip<8;strip++) {
                float bend=(strip>=2 && strip<=5) ? phase : 0;
                float x=.13f+strip*.093f;
                for (int j=0;j<6;j++) {
                    float t=(j+.5f)/6f;
                    p.pushPose();
                    p.translate(x,.91f-j*.068f,.94f+bend*t*t*.20f);
                    p.mulPose(Axis.XP.rotationDegrees(-bend*t*55));
                    cube(p,buffer,light,overlay,Blocks.BLACK_CONCRETE,0,-.071f,0,.085f,.071f,.025f);
                    p.popPose();
                }
            }
        }
        p.popPose();
    }
}
