package dev.vending.client;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.mojang.math.Axis;
import dev.vending.VendingMod;
import dev.vending.block.VendingBlock;
import dev.vending.block.VendingGlowEntity;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.blockentity.BlockEntityRenderer;
import net.minecraft.client.renderer.blockentity.BlockEntityRendererProvider;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.core.Direction;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.block.state.properties.DoubleBlockHalf;
import org.joml.Matrix4f;

/** Unbranded goods and shelf highlights are emissive; the block also emits world light. */
public final class VendingGlowRenderer implements BlockEntityRenderer<VendingGlowEntity> {
    public VendingGlowRenderer(BlockEntityRendererProvider.Context context) { }
    @Override public void render(VendingGlowEntity entity, float partial, PoseStack pose, MultiBufferSource buffers, int light, int overlay) {
        var state = entity.getBlockState();
        if (!(state.getBlock() instanceof VendingBlock)) return;
        Direction facing = state.getValue(VendingBlock.FACING);
        float rotation = switch (facing) { case EAST -> -90; case SOUTH -> 180; case WEST -> 90; default -> 0; };
        String half = state.getValue(VendingBlock.HALF) == DoubleBlockHalf.UPPER ? "upper" : "lower";
        ResourceLocation tex = new ResourceLocation(VendingMod.ID, "textures/block/vending_glow_" + half + ".png");
        pose.pushPose();
        pose.translate(.5, 0, .5);
        pose.mulPose(Axis.YP.rotationDegrees(rotation));
        Matrix4f matrix = pose.last().pose();
        VertexConsumer v = buffers.getBuffer(RenderType.entityCutoutNoCull(tex));
        float z = -0.501f;
        v.vertex(matrix,-.5f,1,z).color(255,255,255,255).uv(0,0).overlayCoords(OverlayTexture.NO_OVERLAY).uv2(0xF000F0).normal(pose.last().normal(),0,0,-1).endVertex();
        v.vertex(matrix,.5f,1,z).color(255,255,255,255).uv(1,0).overlayCoords(OverlayTexture.NO_OVERLAY).uv2(0xF000F0).normal(pose.last().normal(),0,0,-1).endVertex();
        v.vertex(matrix,.5f,0,z).color(255,255,255,255).uv(1,1).overlayCoords(OverlayTexture.NO_OVERLAY).uv2(0xF000F0).normal(pose.last().normal(),0,0,-1).endVertex();
        v.vertex(matrix,-.5f,0,z).color(255,255,255,255).uv(0,1).overlayCoords(OverlayTexture.NO_OVERLAY).uv2(0xF000F0).normal(pose.last().normal(),0,0,-1).endVertex();
        pose.popPose();
    }
}
