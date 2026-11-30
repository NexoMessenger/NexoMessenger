package dev.elevator.modern.block;

import dev.elevator.modern.ModernElevatorMod;
import dev.elevator.modern.entity.ElevatorCabinEntity;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BaseEntityBlock;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.HorizontalDirectionalBlock;
import net.minecraft.world.level.block.Mirror;
import net.minecraft.world.level.block.RenderShape;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.BlockEntityTicker;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.level.block.state.properties.BooleanProperty;
import net.minecraft.world.level.block.state.properties.DirectionProperty;
import net.minecraft.world.level.block.state.properties.IntegerProperty;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.Shapes;
import net.minecraft.world.phys.shapes.VoxelShape;
import org.jetbrains.annotations.Nullable;

public class ElevatorPortalBlock extends BaseEntityBlock {
    public static final int WIDTH = 2;
    public static final int HEIGHT = 3;

    public static final DirectionProperty FACING = HorizontalDirectionalBlock.FACING;
    public static final IntegerProperty PART_X = IntegerProperty.create("part_x", 0, WIDTH - 1);
    public static final IntegerProperty PART_Y = IntegerProperty.create("part_y", 0, HEIGHT - 1);
    public static final BooleanProperty OPEN = BlockStateProperties.OPEN;

    private static final VoxelShape CLOSED_NORTH = Block.box(0.0D, 0.0D, 0.0D, 16.0D, 16.0D, 11.0D);
    private static final VoxelShape CLOSED_SOUTH = Block.box(0.0D, 0.0D, 5.0D, 16.0D, 16.0D, 16.0D);
    private static final VoxelShape CLOSED_EAST = Block.box(5.0D, 0.0D, 0.0D, 16.0D, 16.0D, 16.0D);
    private static final VoxelShape CLOSED_WEST = Block.box(0.0D, 0.0D, 0.0D, 11.0D, 16.0D, 16.0D);

    // Боковые косяки в открытом состоянии (проход по центру полностью свободен)
    private static final VoxelShape JAMB_NORTH_0 = Block.box(11.5D, 0.0D, 0.0D, 16.0D, 16.0D, 10.0D);
    private static final VoxelShape JAMB_NORTH_1 = Block.box(0.0D, 0.0D, 0.0D, 4.5D, 16.0D, 10.0D);
    private static final VoxelShape JAMB_EAST_0 = Block.box(6.0D, 0.0D, 11.5D, 16.0D, 16.0D, 16.0D);
    private static final VoxelShape JAMB_EAST_1 = Block.box(6.0D, 0.0D, 0.0D, 16.0D, 16.0D, 4.5D);
    private static final VoxelShape JAMB_SOUTH_0 = Block.box(0.0D, 0.0D, 6.0D, 4.5D, 16.0D, 16.0D);
    private static final VoxelShape JAMB_SOUTH_1 = Block.box(11.5D, 0.0D, 6.0D, 16.0D, 16.0D, 16.0D);
    private static final VoxelShape JAMB_WEST_0 = Block.box(0.0D, 0.0D, 0.0D, 10.0D, 16.0D, 4.5D);
    private static final VoxelShape JAMB_WEST_1 = Block.box(0.0D, 0.0D, 11.5D, 10.0D, 16.0D, 16.0D);

    public ElevatorPortalBlock(Properties properties) {
        super(properties);
        this.registerDefaultState(this.stateDefinition.any()
                .setValue(FACING, Direction.NORTH)
                .setValue(PART_X, 0)
                .setValue(PART_Y, 0)
                .setValue(OPEN, false));
    }

    @Override
    public RenderShape getRenderShape(BlockState state) {
        return RenderShape.MODEL;
    }

    private VoxelShape getClosedShape(Direction facing) {
        return switch (facing) {
            case SOUTH -> CLOSED_SOUTH;
            case EAST -> CLOSED_EAST;
            case WEST -> CLOSED_WEST;
            default -> CLOSED_NORTH;
        };
    }

    private VoxelShape getOpenJambShape(Direction facing, int partX) {
        return switch (facing) {
            case EAST -> partX == 0 ? JAMB_EAST_0 : JAMB_EAST_1;
            case SOUTH -> partX == 0 ? JAMB_SOUTH_0 : JAMB_SOUTH_1;
            case WEST -> partX == 0 ? JAMB_WEST_0 : JAMB_WEST_1;
            default -> partX == 0 ? JAMB_NORTH_0 : JAMB_NORTH_1;
        };
    }

    @Override
    public VoxelShape getShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) {
        Direction facing = state.getValue(FACING);
        if (state.getValue(OPEN) && state.getValue(PART_Y) < 2) {
            return getOpenJambShape(facing, state.getValue(PART_X));
        }
        return getClosedShape(facing);
    }

    @Override
    public VoxelShape getCollisionShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) {
        if (state.getValue(OPEN) && state.getValue(PART_Y) < 2) {
            return Shapes.empty();
        }
        return getClosedShape(state.getValue(FACING));
    }

    @Nullable
    @Override
    public BlockState getStateForPlacement(BlockPlaceContext context) {
        Direction facing = context.getHorizontalDirection().getOpposite();
        BlockPos origin = context.getClickedPos();
        Level level = context.getLevel();

        if (origin.getY() + HEIGHT - 1 >= level.getMaxBuildHeight()) {
            return null;
        }

        for (int py = 0; py < HEIGHT; py++) {
            for (int px = 0; px < WIDTH; px++) {
                BlockPos checkPos = ElevatorGeometry.getPortalPartPos(origin, facing, px, py);
                if (!level.getWorldBorder().isWithinBounds(checkPos)) {
                    return null;
                }
                if (!level.getBlockState(checkPos).canBeReplaced(context)) {
                    return null;
                }
            }
        }

        return this.defaultBlockState()
                .setValue(FACING, facing)
                .setValue(PART_X, 0)
                .setValue(PART_Y, 0)
                .setValue(OPEN, false);
    }

    @Override
    public void setPlacedBy(Level level, BlockPos pos, BlockState state, @Nullable LivingEntity placer, ItemStack stack) {
        super.setPlacedBy(level, pos, state, placer, stack);
        if (level.isClientSide) {
            return;
        }
        Direction facing = state.getValue(FACING);
        for (int py = 0; py < HEIGHT; py++) {
            for (int px = 0; px < WIDTH; px++) {
                if (px == 0 && py == 0) {
                    continue;
                }
                BlockPos partPos = ElevatorGeometry.getPortalPartPos(pos, facing, px, py);
                level.setBlock(partPos, state
                        .setValue(PART_X, px)
                        .setValue(PART_Y, py)
                        .setValue(OPEN, false), 3);
            }
        }
    }

    public static void setPortalPassable(Level level, BlockPos masterPos, Direction facing, boolean passable) {
        for (int py = 0; py < HEIGHT; py++) {
            for (int px = 0; px < WIDTH; px++) {
                BlockPos partPos = ElevatorGeometry.getPortalPartPos(masterPos, facing, px, py);
                BlockState st = level.getBlockState(partPos);
                if (st.getBlock() instanceof ElevatorPortalBlock && st.getValue(OPEN) != passable) {
                    level.setBlock(partPos, st.setValue(OPEN, passable), 3);
                }
            }
        }
    }

    @Override
    public void playerWillDestroy(Level level, BlockPos pos, BlockState state, Player player) {
        Direction facing = state.getValue(FACING);
        int partX = state.getValue(PART_X);
        int partY = state.getValue(PART_Y);
        BlockPos masterPos = ElevatorGeometry.getPortalMasterPos(pos, facing, partX, partY);

        if (!level.isClientSide) {
            for (int py = 0; py < HEIGHT; py++) {
                for (int px = 0; px < WIDTH; px++) {
                    BlockPos p = ElevatorGeometry.getPortalPartPos(masterPos, facing, px, py);
                    if (p.equals(pos)) {
                        continue;
                    }
                    BlockState other = level.getBlockState(p);
                    if (other.is(this)) {
                        boolean drop = !player.isCreative() && px == 0 && py == 0;
                        level.destroyBlock(p, drop, player);
                    }
                }
            }
        }
        super.playerWillDestroy(level, pos, state, player);
    }

    @Override
    public void onRemove(BlockState state, Level level, BlockPos pos, BlockState newState, boolean movedByPiston) {
        if (!state.is(newState.getBlock())) {
            Direction facing = state.getValue(FACING);
            BlockPos masterPos = ElevatorGeometry.getPortalMasterPos(
                    pos, facing, state.getValue(PART_X), state.getValue(PART_Y));
            for (int py = 0; py < HEIGHT; py++) {
                for (int px = 0; px < WIDTH; px++) {
                    BlockPos p = ElevatorGeometry.getPortalPartPos(masterPos, facing, px, py);
                    if (!p.equals(pos) && level.getBlockState(p).is(this)) {
                        level.setBlock(p, Blocks.AIR.defaultBlockState(), 35);
                    }
                }
            }
        }
        super.onRemove(state, level, pos, newState, movedByPiston);
    }

    @Override
    public InteractionResult use(BlockState state, Level level, BlockPos pos, Player player, InteractionHand hand, BlockHitResult hit) {
        // Если в руке предмет кабины лифта, передаём обработку предмету для установки кабины в шахту
        ItemStack held = player.getItemInHand(hand);
        if (held.is(ModernElevatorMod.ELEVATOR_CABIN_ITEM.get())) {
            return InteractionResult.PASS;
        }

        if (level.isClientSide) {
            return InteractionResult.SUCCESS;
        }

        Direction facing = state.getValue(FACING);
        BlockPos masterPos = ElevatorGeometry.getPortalMasterPos(
                pos, facing, state.getValue(PART_X), state.getValue(PART_Y));
        double[] shaftXZ = ElevatorGeometry.getShaftCenterXZ(masterPos, facing);

        ElevatorCabinEntity cabin = ElevatorShaftHelper.findCabinInShaft(level, shaftXZ[0], shaftXZ[1]);
        if (cabin == null) {
            player.displayClientMessage(
                    Component.translatable("message.modern_elevator.no_cabin_in_shaft"), true);
            return InteractionResult.CONSUME;
        }

        level.playSound(null, pos, SoundEvents.STONE_BUTTON_CLICK_ON, SoundSource.BLOCKS, 0.65F, 1.35F);
        cabin.callFromHallFloor(masterPos.getY(), player);
        return InteractionResult.CONSUME;
    }

    @Nullable
    @Override
    public BlockEntity newBlockEntity(BlockPos pos, BlockState state) {
        if (state.getValue(PART_X) == 0 && state.getValue(PART_Y) == 0) {
            return new ElevatorPortalBlockEntity(pos, state);
        }
        return null;
    }

    @Nullable
    @Override
    public <T extends BlockEntity> BlockEntityTicker<T> getTicker(Level level, BlockState state, BlockEntityType<T> type) {
        if (level.isClientSide && state.getValue(PART_X) == 0 && state.getValue(PART_Y) == 0) {
            return createTickerHelper(type, ModernElevatorMod.ELEVATOR_PORTAL_BE.get(), ElevatorPortalBlockEntity::clientTick);
        }
        return null;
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
        builder.add(FACING, PART_X, PART_Y, OPEN);
    }
}
