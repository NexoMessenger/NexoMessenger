package dev.elevator.modern.client;

import dev.elevator.modern.block.ElevatorPortalBlockEntity;
import net.minecraft.client.renderer.blockentity.BlockEntityRenderer;
import net.minecraft.client.renderer.blockentity.BlockEntityRendererProvider;
import net.minecraft.resources.ResourceLocation;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Matrix4f;
import net.minecraft.client.renderer.MultiBufferSource;

public class ElevatorPortalRenderer extends BlockEntityRenderer<ElevatorPortalBlockEntity> {
    private static final ResourceLocation TEXTURE = new ResourceLocation(
            "modern_elevator", "textures/entity/cabin_atlas.png");

    public ElevatorPortalRenderer(BlockEntityRendererProvider.Context context) {
        super(context);
    }

    @Override
    public void render(ElevatorPortalBlockEntity blockEntity, float partialTick, PoseStack poseStack, MultiBufferSource buffer, int packedLight, int packedOverlay) {
        super.render(blockEntity, partialTick, poseStack, buffer, packedLight, packedOverlay);
        // Рендеринг портала (здесь будет логика отрисовки модели)
    }
}
