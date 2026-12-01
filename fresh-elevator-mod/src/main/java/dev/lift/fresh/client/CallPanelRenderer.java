package dev.lift.fresh.client;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import dev.lift.fresh.FreshLift;
import dev.lift.fresh.block.CallPanelEntity;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.blockentity.BlockEntityRenderer;
import net.minecraft.client.renderer.blockentity.BlockEntityRendererProvider;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.resources.ResourceLocation;
import org.joml.Matrix4f;

public final class CallPanelRenderer implements BlockEntityRenderer<CallPanelEntity> {
    public CallPanelRenderer(BlockEntityRendererProvider.Context context) { }
    @Override public void render(CallPanelEntity panel, float partial, PoseStack pose, MultiBufferSource buffers, int light, int overlay) {
        int floor = panel.displayFloor();
        String digits = floor >= 1 && floor <= 64 ? Integer.toString(floor) : "-";
        float digitWidth = 0.12f, total = digitWidth * digits.length();
        for (int i = 0; i < digits.length(); i++) {
            String name = digits.charAt(i) == '-' ? "digit_dash" : "digit_" + digits.charAt(i);
            ResourceLocation texture = new ResourceLocation(FreshLift.ID, "textures/entity/" + name + ".png");
            VertexConsumer v = buffers.getBuffer(RenderType.entityCutoutNoCull(texture));
            Matrix4f m = pose.last().pose();
            float x = 0.5f - total / 2 + i * digitWidth, z = 12f / 16f - 0.001f;
            float top = 0.922f, bottom = 0.728f;
            v.vertex(m,x,top,z).color(255,255,255,255).uv(0,0).overlayCoords(OverlayTexture.NO_OVERLAY).uv2(0xF000F0).normal(pose.last().normal(),0,0,-1).endVertex();
            v.vertex(m,x+digitWidth,top,z).color(255,255,255,255).uv(1,0).overlayCoords(OverlayTexture.NO_OVERLAY).uv2(0xF000F0).normal(pose.last().normal(),0,0,-1).endVertex();
            v.vertex(m,x+digitWidth,bottom,z).color(255,255,255,255).uv(1,1).overlayCoords(OverlayTexture.NO_OVERLAY).uv2(0xF000F0).normal(pose.last().normal(),0,0,-1).endVertex();
            v.vertex(m,x,bottom,z).color(255,255,255,255).uv(0,1).overlayCoords(OverlayTexture.NO_OVERLAY).uv2(0xF000F0).normal(pose.last().normal(),0,0,-1).endVertex();
        }
    }
}
