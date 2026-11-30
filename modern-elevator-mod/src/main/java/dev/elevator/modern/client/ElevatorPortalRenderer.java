package dev.elevator.modern.client;

import dev.elevator.modern.ModernElevatorMod;
import dev.elevator.modern.block.ElevatorPortalBlock;
import dev.elevator.modern.block.ElevatorPortalBlockEntity;
import net.minecraft.client.renderer.BlockEntityWithoutLevelRenderer;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.blockentity.BlockEntityRenderDispatcher;
import net.minecraft.core.Direction;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.block.state.BlockState;
import org.joml.Matrix4f;

public class ElevatorPortalRenderer extends BlockEntityWithoutLevelRenderer<ElevatorPortalBlockEntity, ElevatorPortalBlockEntity> {
    private static final ResourceLocation TEXTURE = new ResourceLocation(
            "modern_elevator", "textures/entity/cabin_atlas.png");

    public ElevatorPortalRenderer(BlockEntityRenderDispatcher dispatcher) {
        super(dispatcher, Minecraft.getInstance().getItemRenderer());
    }

    @Override
    public void render(ElevatorPortalBlockEntity be, float partialTick, Matrix4f matrix, MultiBufferSource buffer, int packedLight, int packedOverlay) {
        BlockState state = be.getBlockState();
        if (state.getBlock() instanceof ElevatorPortalBlock) {
            Direction facing = state.getValue(ElevatorPortalBlock.FACING);
            float doorOpen = be.getLerpedDoorOpen(partialTick);
            // Рендеринг табло этажа и стрелки на портале (текстура из cabin_atlas)
            // Здесь можно нарисовать плавающую надпись, но в рамках базового рендера — просто обновляем блок-энтити
            // (полный 3D рендер полигонов портала делегируется модели JSON)
        }
    }
}
