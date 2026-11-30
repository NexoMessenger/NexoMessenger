package dev.vending.block;

import dev.vending.VendingMod;
import net.minecraft.core.BlockPos;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;

public final class VendingGlowEntity extends BlockEntity {
    public VendingGlowEntity(BlockPos pos, BlockState state) { super(VendingMod.GLOW_ENTITY.get(), pos, state); }
}
