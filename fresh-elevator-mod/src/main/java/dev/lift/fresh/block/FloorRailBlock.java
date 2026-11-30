package dev.lift.fresh.block;

import dev.lift.fresh.entity.CabinEntity;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.BlockHitResult;
import java.util.List;

public final class FloorRailBlock extends GuideRailBlock {
    public FloorRailBlock(Properties properties) { super(properties); }
    @Override public InteractionResult use(BlockState state, Level world, BlockPos pos, Player player, InteractionHand hand, BlockHitResult hit) {
        if (world.isClientSide) return InteractionResult.SUCCESS;
        ServerLevel level = (ServerLevel) world;
        int x0 = pos.getX() + 1, z0 = pos.getZ();
        AABB shaft = new AABB(x0, level.getMinBuildHeight(), z0, x0 + 2, level.getMaxBuildHeight(), z0 + 2);
        List<CabinEntity> cabins = level.getEntitiesOfClass(CabinEntity.class, shaft, cabin -> cabin.shaftX() == x0 && cabin.shaftZ() == z0);
        if (cabins.size() != 1) {
            player.displayClientMessage(Component.literal("Кабина в этой шахте не найдена."), true);
        } else if (!cabins.get(0).requestCall(pos.getY(), 0)) {
            player.displayClientMessage(Component.literal("Лифт занят или направляющие прерваны."), true);
        }
        return InteractionResult.CONSUME;
    }
}
