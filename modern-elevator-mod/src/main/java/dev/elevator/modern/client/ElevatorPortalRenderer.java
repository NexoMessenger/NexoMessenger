package dev.elevator.modern.client;

import dev.elevator.modern.block.ElevatorPortalBlockEntity;
import net.minecraft.client.renderer.blockentity.BlockEntityWithoutLevelRenderer;
import net.minecraft.client.renderer.blockentity.BlockEntityRendererProvider;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.PoseStack;

public class ElevatorPortalRenderer extends BlockEntityWithoutLevelRenderer<ElevatorPortalBlockEntity, ElevatorPortalBlockEntity> {
    private static final ResourceLocation TEXTURE = new ResourceLocation(
            "modern_elevator", "textures/entity/cabin_atlas.png");

    public ElevatorPortalRenderer() {
        super(null, null);
    }

    @Override
    public void renderByItem(ElevatorPortalBlockEntity blockEntity, PoseStack poseStack, MultiBufferSource buffer, int packedLight, int packedOverlay) {
        super.renderByItem(blockEntity, poseStack, buffer, packedLight, packedOverlay);
        // Рендеринг портала (здесь будет логика отрисовки модели)
    }
}
