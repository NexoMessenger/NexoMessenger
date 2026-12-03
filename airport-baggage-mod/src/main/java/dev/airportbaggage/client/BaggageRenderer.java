package dev.airportbaggage.client;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import dev.airportbaggage.BaggageBelt;
import dev.airportbaggage.BaggageEntity;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.blockentity.BlockEntityRenderer;
import net.minecraft.client.renderer.blockentity.BlockEntityRendererProvider;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;

/** Local visual preview: real payload and progress are saved/synchronised by the server. */
public final class BaggageRenderer implements BlockEntityRenderer<BaggageEntity> {
    public BaggageRenderer(BlockEntityRendererProvider.Context ctx) {}
    private static void cube(PoseStack p,MultiBufferSource b,int l,int o,Block block,float x,float y,float z,float sx,float sy,float sz) {
        p.pushPose(); p.translate(x,y,z); p.scale(sx,sy,sz);
        Minecraft.getInstance().getBlockRenderer().renderSingleBlock(block.defaultBlockState(),p,b,l,o);
        p.popPose();
    }
    @Override public void render(BaggageEntity be,float partial,PoseStack p,MultiBufferSource b,int light,int overlay) {
        if(be.getLevel()==null) return;
        var block=(BaggageBelt)be.getBlockState().getBlock();
        p.pushPose();p.translate(.5,0,.5);p.mulPose(Axis.YP.rotationDegrees(-be.getBlockState().getValue(BaggageBelt.FACING).toYRot()));p.translate(-.5,0,-.5);
        float phase=(float)((be.getLevel().getGameTime()+partial)*.025 % .25);
        for(int i=0;i<4;i++) {
            float z=i*.25f+phase;
            if(z<.98f) cube(p,b,light,overlay,Blocks.LIGHT_GRAY_CONCRETE,.06f,.252f-(block.isSlope()?z:0),z,.88f,.012f,.018f);
        }
        float progress=be.progress(partial);
        if(!be.isEmpty()) {
            float z=.28f+progress, y=.26f-(block.isSlope()?progress:0);
            cube(p,b,light,overlay,Blocks.BROWN_TERRACOTTA,.28f,y,z,.44f,.34f,.42f);
            cube(p,b,light,overlay,Blocks.BLACK_CONCRETE,.46f,y+.34f,z+.13f,.08f,.05f,.16f);
        }
        if(block.isCurtain()) {
            // A volumetric eight-strip curtain that opens while a bag passes.
            float flex=be.isEmpty()?0:Math.max(0,1-Math.abs(progress-.5f)/.45f);
            for(int i=0;i<8;i++) for(int j=0;j<6;j++) {
                float t=(j+.5f)/6f;
                p.pushPose();p.translate(.08f+i*.105f,1.1f-j*.125f,.82f+flex*t*t*.16f);
                p.mulPose(Axis.XP.rotationDegrees(-flex*t*45));
                cube(p,b,light,overlay,Blocks.BLACK_CONCRETE,0,-.13f,0,.095f,.13f,.035f);p.popPose();
            }
            cube(p,b,light,overlay,Blocks.IRON_BLOCK,0,.25f,.78f,.075f,.95f,.12f);
            cube(p,b,light,overlay,Blocks.IRON_BLOCK,.925f,.25f,.78f,.075f,.95f,.12f);
            cube(p,b,light,overlay,Blocks.IRON_BLOCK,0,1.15f,.78f,1f,.08f,.12f);
        }
        p.popPose();
    }
}
