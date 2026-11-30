package dev.elevator.modern.block;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.HorizontalDirectionalBlock;
import net.minecraft.world.level.block.Mirror;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.DirectionProperty;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.Shapes;
import net.minecraft.world.phys.shapes.VoxelShape;

public abstract class ShaftRailBaseBlock extends Block {
    public static final DirectionProperty FACING = HorizontalDirectionalBlock.FACING;

    private static final VoxelShape SHAPE_NORTH = Block.box(3.0D, 0.0D, 9.0D, 13.0D, 16.0D, 16.0D);
    private static final VoxelShape SHAPE_SOUTH = Block.box(3.0D, 0.0D, 0.0D, 13.0D, 16.0D, 7.0D);
    private static final VoxelShape SHAPE_EAST = Block.box(0.0D, 0.0D, 3.0D, 7.0D, 16.0D, 13.0D);
    private static final VoxelShape SHAPE_WEST = Block.box(9.0D, 0.0D, 3.0D, 16.0D, 16.0D, 13.0D);

    protected ShaftRailBaseBlock(Properties properties) {
        super(properties);
        this.registerDefaultState(this.stateDefinition.any().setValue(FACING, Direction.NORTH));
    }

    @Override
    public BlockState getStateForPlacement(BlockPlaceContext context) {
        Direction face = context.getClickedFace();
        if (face.getAxis().isHorizontal()) {
            return this.defaultBlockState().setValue(FACING, face);
        }
        return this.defaultBlockState().setValue(FACING, context.getHorizontalDirection().getOpposite());
    }

    @Override
    public VoxelShape getShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) {
        return switch (state.getValue(FACING)) {
            case SOUTH -> SHAPE_SOUTH;
            case EAST -> SHAPE_EAST;
            case WEST -> SHAPE_WEST;
            default -> SHAPE_NORTH;
        };
    }

    @Override
    public VoxelShape getCollisionShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) {
        // Пустая коллизия, чтобы кабина и пассажиры скользили вдоль направляющих без зацепов
        return Shapes.empty();
    }

    @Override
    public InteractionResult use(BlockState state, Level level, BlockPos pos, Player player, InteractionHand hand, BlockHitResult hit) {
        ItemStack held = player.getItemInHand(hand);
        if (held.getItem() instanceof BlockItem blockItem && blockItem.getBlock() instanceof ShaftRailBaseBlock railToPlace
                && !(railToPlace instanceof ShaftBufferBlock)) {
            Direction facing = state.getValue(FACING);
            for (int dy = 1; dy <= 64; dy++) {
                BlockPos target = pos.above(dy);
                if (target.getY() >= level.getMaxBuildHeight()) {
                    break;
                }
                BlockState existing = level.getBlockState(target);
                if (existing.getBlock() instanceof ShaftRailBaseBlock) {
                    continue;
                }
                if (existing.canBeReplaced()) {
                    if (!level.isClientSide) {
                        BlockState placed = railToPlace.defaultBlockState().setValue(FACING, facing);
                        level.setBlock(target, placed, 3);
                        level.playSound(null, target, SoundEvents.NETHERITE_BLOCK_PLACE, SoundSource.BLOCKS, 0.8F, 1.15F);
                        if (!player.getAbilities().instabuild) {
                            held.shrink(1);
                        }
                    }
                    return InteractionResult.sidedSuccess(level.isClientSide);
                }
                break;
            }
        }
        return InteractionResult.PASS;
    }

    @Override
    public BlockState rotate(BlockState state, Rotation rotation) {
        return state.setValue(FACING, rotation.rotate(state.getValue(FACING)));
    }

    @Override
    public BlockState mirror(BlockState state, Mirror mirror) {
        return state.rotate(mirror.getRotation(state.getValue(FACING)));
    }

    @Override
    protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> builder) {
        builder.add(FACING);
    }
}
