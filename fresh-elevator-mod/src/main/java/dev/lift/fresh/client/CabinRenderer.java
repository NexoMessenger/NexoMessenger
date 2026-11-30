package dev.lift.fresh.client;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import dev.lift.fresh.FreshLift;
import dev.lift.fresh.entity.CabinEntity;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.entity.EntityRenderer;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.resources.ResourceLocation;
import org.joml.Matrix4f;

public final class CabinRenderer extends EntityRenderer<CabinEntity> {
    public CabinRenderer(EntityRendererProvider.Context context) { super(context); this.shadowRadius = 0; }
    private static ResourceLocation texture(String name) { return new ResourceLocation(FreshLift.ID, "textures/entity/" + name + ".png"); }
    @Override public ResourceLocation getTextureLocation(CabinEntity entity) { return texture("cabin_back_wall"); }

    @Override public void render(CabinEntity cabin, float yaw, float partial, PoseStack pose, MultiBufferSource buffers, int light) {
        // All surfaces are double-sided; the model is fixed to the north-facing shaft.
        quad(pose, buffers, light, "cabin_floor", -0.95f,0.02f,-0.95f, 0.95f,0.02f,-0.95f, 0.95f,0.02f,0.95f, -0.95f,0.02f,0.95f);
        quad(pose, buffers, light, "cabin_ceiling", -0.95f,2.78f,0.95f, 0.95f,2.78f,0.95f, 0.95f,2.78f,-0.95f, -0.95f,2.78f,-0.95f);
        quad(pose, buffers, light, "cabin_back_wall", -0.95f,2.78f,0.95f, 0.95f,2.78f,0.95f, 0.95f,0.02f,0.95f, -0.95f,0.02f,0.95f);
        quad(pose, buffers, light, "cabin_mirror_wall", -0.95f,2.78f,-0.95f, -0.95f,2.78f,0.95f, -0.95f,0.02f,0.95f, -0.95f,0.02f,-0.95f);
        quad(pose, buffers, light, "cabin_control_wall", 0.95f,2.78f,0.95f, 0.95f,2.78f,-0.95f, 0.95f,0.02f,-0.95f, 0.95f,0.02f,0.95f);
        quad(pose, buffers, light, "exterior_header_indicator", -0.95f,2.78f,-0.96f, 0.95f,2.78f,-0.96f, 0.95f,2.40f,-0.96f, -0.95f,2.40f,-0.96f);
        quad(pose, buffers, light, "exterior_portal_side", -0.95f,2.40f,-0.96f, -0.78f,2.40f,-0.96f, -0.78f,0.02f,-0.96f, -0.95f,0.02f,-0.96f);
        quad(pose, buffers, light, "exterior_portal_side", 0.78f,2.40f,-0.96f, 0.95f,2.40f,-0.96f, 0.95f,0.02f,-0.96f, 0.78f,0.02f,-0.96f);
        float slide = cabin.doorProgress(partial) * 0.78f;
        quad(pose, buffers, light, "exterior_door_left", -0.78f-slide,2.40f,-0.955f, -slide,2.40f,-0.955f, -slide,0.02f,-0.955f, -0.78f-slide,0.02f,-0.955f);
        quad(pose, buffers, light, "exterior_door_right", slide,2.40f,-0.955f, 0.78f+slide,2.40f,-0.955f, 0.78f+slide,0.02f,-0.955f, slide,0.02f,-0.955f);
        quad(pose, buffers, light, "cabin_roller_shoe", -0.96f,0.85f,-0.2f, -0.96f,0.85f,0.35f, -0.96f,0.30f,0.35f, -0.96f,0.30f,-0.2f);
        quad(pose, buffers, light, "cabin_roller_shoe", 0.96f,0.85f,0.35f, 0.96f,0.85f,-0.2f, 0.96f,0.30f,-0.2f, 0.96f,0.30f,0.35f);
        int number = cabin.floorNumber();
        if (number > 0 && number <= 64) {
            String digits = Integer.toString(number);
            float total = digits.length() * 0.09f;
            for (int i = 0; i < digits.length(); i++) {
                float x = -total / 2 + i * 0.09f;
                String t = "digit_" + digits.charAt(i);
                quad(pose, buffers, 0xF000F0, t, x,2.68f,-0.965f, x+0.09f,2.68f,-0.965f, x+0.09f,2.52f,-0.965f, x,2.52f,-0.965f);
            }
        }
        super.render(cabin, yaw, partial, pose, buffers, light);
    }

    private static void quad(PoseStack pose, MultiBufferSource buffers, int light, String name,
            float x1,float y1,float z1, float x2,float y2,float z2, float x3,float y3,float z3, float x4,float y4,float z4) {
        VertexConsumer vertex = buffers.getBuffer(RenderType.entityCutoutNoCull(texture(name)));
        Matrix4f matrix = pose.last().pose();
        vertex.vertex(matrix,x1,y1,z1).color(255,255,255,255).uv(0,0).overlayCoords(OverlayTexture.NO_OVERLAY).uv2(light).normal(pose.last().normal(),0,1,0).endVertex();
        vertex.vertex(matrix,x2,y2,z2).color(255,255,255,255).uv(1,0).overlayCoords(OverlayTexture.NO_OVERLAY).uv2(light).normal(pose.last().normal(),0,1,0).endVertex();
        vertex.vertex(matrix,x3,y3,z3).color(255,255,255,255).uv(1,1).overlayCoords(OverlayTexture.NO_OVERLAY).uv2(light).normal(pose.last().normal(),0,1,0).endVertex();
        vertex.vertex(matrix,x4,y4,z4).color(255,255,255,255).uv(0,1).overlayCoords(OverlayTexture.NO_OVERLAY).uv2(light).normal(pose.last().normal(),0,1,0).endVertex();
    }
}
