package dev.elevator.modern.client;

import dev.elevator.modern.entity.ElevatorCabinEntity;
import net.minecraft.client.renderer.entity.EntityRenderer;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.resources.ResourceLocation;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Matrix4f;
import net.minecraft.client.renderer.MultiBufferSource;

public class ElevatorCabinRenderer extends EntityRenderer<ElevatorCabinEntity> {
    private static final ResourceLocation TEXTURE = new ResourceLocation(
            "modern_elevator", "textures/entity/cabin_atlas.png");

    public ElevatorCabinRenderer(EntityRendererProvider.Context context) {
        super(context);
    }

    @Override
    public void render(ElevatorCabinEntity entity, float entityYaw, float partialTick, Matrix4f matrix, MultiBufferSource buffer, int packedLight) {
        super.render(entity, entityYaw, partialTick, matrix, buffer, packedLight);
        // Рендеринг кабины (здесь будет логика отрисовки модели)
        // В данном примере просто рендер текстуры (для теста)
    }

    @Override
    public ResourceLocation getTextureLocation(ElevatorCabinEntity entity) {
        return TEXTURE;
    }
}
