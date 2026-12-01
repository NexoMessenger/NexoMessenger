package dev.busboard;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.renderer.LightTexture;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.blockentity.BlockEntityRenderer;
import net.minecraft.client.renderer.blockentity.BlockEntityRendererProvider;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;

/** Draws server-provided data over the board; never synthesizes bus arrivals. */
public final class BusBoardRenderer implements BlockEntityRenderer<BusBoardEntity> {
    private final Font font;
    public BusBoardRenderer(BlockEntityRendererProvider.Context context) { font=context.getFont(); }
    @Override public void render(BusBoardEntity entity,float partial,PoseStack pose,MultiBufferSource buffer,int light,int overlay) {
        Direction facing=entity.getBlockState().getValue(BusBoardBlock.FACING);
        float rotation=switch(facing) { case EAST -> 90;case SOUTH -> 180;case WEST -> 270;default -> 0; };
        pose.pushPose();pose.translate(.5,.5,.5);pose.mulPose(Axis.YP.rotationDegrees(-rotation));
        pose.translate(.5,.5,.3125-.002);pose.scale(-1F/256F,-1F/256F,1F/256F);
        long day=entity.getLevel()==null?0:entity.getLevel().getDayTime();
        int minute=(int)Math.floorMod((day+6000)*60/1000,1440);
        draw(pose,buffer,String.format(java.util.Locale.ROOT,"%02d:%02d",minute/60,minute%60),165,27,77,1.6f,0xFFFFB423);
        var snapshot=entity.snapshot();
        if (!snapshot.status().isEmpty()) draw(pose,buffer,snapshot.status(),18,123,220,1.3f,0xFFFFB423);
        for(int i=0;i<snapshot.rows().size();i++) {
            var r=snapshot.rows().get(i);float y=100+i*35;
            draw(pose,buffer,r.route(),15,y,42,1.25f,0xFFFFB423);
            draw(pose,buffer,r.destination(),65,y,122,1.25f,0xFFFFB423);
            draw(pose,buffer,r.waiting(),191,y,52,1.25f,0xFFFFB423);
        }
        pose.popPose();
    }
    private void draw(PoseStack pose,MultiBufferSource buffer,String text,float x,float y,float maxWidth,float desired,int color) {
        int width=font.width(text);if(width==0)return;
        float scale=Math.min(desired,maxWidth/width);
        pose.pushPose();pose.translate(x,y,0);pose.scale(scale,scale,1);
        font.drawInBatch(Component.literal(text),0,0,color,false,pose.last().pose(),buffer,Font.DisplayMode.NORMAL,0,LightTexture.FULL_BRIGHT);
        pose.popPose();
    }
}
