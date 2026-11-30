package dev.elevator.modern.client;

import dev.elevator.modern.entity.ElevatorCabinEntity;
import net.minecraft.client.renderer.entity.EntityRenderer;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.PoseStack;

public class ElevatorCabinRenderer extends EntityRenderer<ElevatorCabinEntity> {
    private static final ResourceLocation TEXTURE = new ResourceLocation(
            "modern_elevator", "textures/entity/cabin_atlas.png");

    public ElevatorCabinRenderer(EntityRendererProvider.Context context) {
        super(context);
    }

    @Override
    public void render(ElevatorCabinEntity entity, float entityYaw, float partialTick, PoseStack poseStack, MultiBufferSource buffer, int packedLight) {
        super.render(entity, entityYaw, partialTick, poseStack, buffer, packedLight);
        // Рендеринг кабины (здесь будет логика отрисовки модели)
        // В данном примере просто рендер текстуры (для теста)
    }

    @Override
    public ResourceLocation getTextureLocation(ElevatorCabinEntity entity) {
        return TEXTURE;
    }
}
