package dev.burger.client;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import dev.burger.block.OrderBoardBlock;
import dev.burger.block.OrderBoardEntity;
import net.minecraft.client.gui.Font;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.blockentity.BlockEntityRenderer;
import net.minecraft.client.renderer.blockentity.BlockEntityRendererProvider;
import net.minecraft.core.Direction;

public final class BoardRenderer implements BlockEntityRenderer<OrderBoardEntity> {
    private final Font font;
    public BoardRenderer(BlockEntityRendererProvider.Context c){font=c.getFont();}
    @Override public void render(OrderBoardEntity board,float partial,PoseStack pose,MultiBufferSource buffers,int light,int overlay){
        Direction dir=board.getBlockState().getValue(OrderBoardBlock.FACING);
        float rotate=switch(dir){case EAST -> -90;case SOUTH -> 180;case WEST -> 90;default -> 0;};
        pose.pushPose();pose.translate(.5,0,.5);pose.mulPose(Axis.YP.rotationDegrees(rotate));pose.translate(-.44,.84,-.502);pose.scale(.008f,-.008f,.008f);
        line(pose,buffers,"ГОТОВИТСЯ",0,0,0xffd77e);line(pose,buffers,"ГОТОВО",58,0,0x86efa4);
        String[] a=board.cooking().split(" "),b=board.ready().split(" ");
        for(int i=0;i<Math.min(4,a.length);i++)line(pose,buffers,a[i],0,19+i*17,0xffe6b0);
        for(int i=0;i<Math.min(4,b.length);i++)line(pose,buffers,b[i],58,19+i*17,0xa6f6b2);
        pose.popPose();
    }
    private void line(PoseStack p,MultiBufferSource b,String text,float x,float y,int color){
        font.drawInBatch(text,x,y,color,false,p.last().pose(),b,Font.DisplayMode.NORMAL,0,0xf000f0);
    }
}
