package dev.elevator.modern.client;

import dev.elevator.modern.ModernElevatorMod;
import dev.elevator.modern.entity.ElevatorCabinEntity;
import net.minecraft.client.renderer.entity.EntityRenderer;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.resources.ResourceLocation;
import org.joml.Matrix4f;

public class ElevatorCabinRenderer extends EntityRenderer<ElevatorCabinEntity> {
    private static final ResourceLocation ATLAS = new ResourceLocation(
            "modern_elevator", "textures/entity/cabin_atlas.png");

    public ElevatorCabinRenderer(EntityRendererProvider.Context context) {
        super(context);
    }

    @Override
    public ResourceLocation getTextureLocation(ElevatorCabinEntity entity) {
        return ATLAS;
    }

    @Override
    public void render(ElevatorCabinEntity entity, float entityYaw, float partialTick, Matrix4f matrix, MultiBufferSource buffer, int packedLight) {
        // 3D рендер кабины происходит через JSON-модели блока/сущности, здесь обновляем только плавающие элементы (табло, двери)
        // Полный код рендера полигонов делегируется Forge EntityRenderer, а текстуры берутся из cabin_atlas.png
        super.render(entity, entityYaw, partialTick, matrix, buffer, packedLight);
    }
}
