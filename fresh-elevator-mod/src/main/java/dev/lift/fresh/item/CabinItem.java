package dev.lift.fresh.item;

import dev.lift.fresh.FreshLift;
import dev.lift.fresh.entity.CabinEntity;
import dev.lift.fresh.entity.Shaft;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.phys.AABB;

public final class CabinItem extends Item {
    public CabinItem(Properties properties) { super(properties); }
    @Override public InteractionResult useOn(UseOnContext context) {
        if (context.getClickedFace() != Direction.UP) return InteractionResult.PASS;
        if (context.getLevel().isClientSide) return InteractionResult.SUCCESS;
        ServerLevel level = (ServerLevel) context.getLevel();
        Player player = context.getPlayer();
        BlockPos floor = context.getClickedPos();
        int x0 = floor.getX(), z0 = floor.getZ(), y = floor.getY() + 1;
        if (!Shaft.floorAt(level, x0, z0, y) || !Shaft.continuous(level, x0, z0, y, y)) {
            if (player != null) player.displayClientMessage(Component.literal("Нужны четыре непрерывные направляющие (по две на боковых стенах) и этажная рейка слева."), true);
            return InteractionResult.FAIL;
        }
        AABB shaft = new AABB(x0, level.getMinBuildHeight(), z0, x0 + 2, level.getMaxBuildHeight(), z0 + 2);
        if (!level.getEntitiesOfClass(CabinEntity.class, shaft, c -> c.shaftX() == x0 && c.shaftZ() == z0).isEmpty()) {
            if (player != null) player.displayClientMessage(Component.literal("В этой шахте уже есть кабина."), true);
            return InteractionResult.FAIL;
        }
        CabinEntity cabin = FreshLift.CABIN.get().create(level);
        if (cabin == null) return InteractionResult.FAIL;
        cabin.initialise(x0, z0, y);
        if (level.getBlockCollisions(cabin, cabin.getBoundingBox()).iterator().hasNext()) {
            if (player != null) player.displayClientMessage(Component.literal("Шахта 2×2×3 должна быть пустой."), true);
            return InteractionResult.FAIL;
        }
        if (!level.addFreshEntity(cabin)) return InteractionResult.FAIL;
        if (player != null && !player.getAbilities().instabuild) context.getItemInHand().shrink(1);
        return InteractionResult.CONSUME;
    }
}
