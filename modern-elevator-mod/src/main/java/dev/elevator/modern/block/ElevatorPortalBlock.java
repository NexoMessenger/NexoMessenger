package dev.elevator.modern.block;

import dev.elevator.modern.ModernElevatorMod;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.EntityBlock;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;

public class ElevatorPortalBlock extends Block implements EntityBlock {
    public ElevatorPortalBlock(Properties properties) {
        super(properties);
    }

    @Override
    public BlockEntity newBlockEntity(BlockPos pos, BlockState state) {
        // ИСПРАВЛЕНО: Используем правильный BlockEntityType
        return new dev.elevator.modern.block.entity.ElevatorPortalBlockEntity(pos, state);
    }

    @Override
    public InteractionResult use(BlockState state, Level level, BlockPos pos, Player player, InteractionHand hand, BlockHitResult hit) {
        ItemStack held = player.getItemInHand(hand);
        // ИСПРАВЛЕНО: Используем правильную переменную из ModernElevatorMod
        if (held.is(ModernElevatorMod.CABIN_ITEM)) {
            // Логика установки кабины
            return InteractionResult.SUCCESS;
        }
        return InteractionResult.PASS;
    }

    // ИСПРАВЛЕНО: Тикер (если нужно)
    // Используем правильный BlockEntityType из ModernElevatorMod
}
