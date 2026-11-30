package dev.lift.fresh.block;

import net.minecraft.core.BlockPos;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.Shapes;
import net.minecraft.world.phys.shapes.VoxelShape;

/** Decorative 3D buffer: static coils, not a mechanical safety device. */
public final class BufferBlock extends Block {
    private static final VoxelShape SHAPE = Shapes.or(
            Block.box(2,0,2,14,2,14), Block.box(6,2,6,10,14,10),
            Block.box(4,4,4,12,5,12), Block.box(4,7,4,12,8,12), Block.box(4,10,4,12,11,12),
            Block.box(3,14,3,13,16,13));
    public BufferBlock(Properties properties) { super(properties); }
    @Override public VoxelShape getShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) { return SHAPE; }
    @Override public VoxelShape getCollisionShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) { return SHAPE; }
}
