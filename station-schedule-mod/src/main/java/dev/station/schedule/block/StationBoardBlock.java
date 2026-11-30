package dev.station.schedule.block;

import dev.station.schedule.ScheduleConstants;
import dev.station.schedule.blockentity.StationBoardBlockEntity;
import dev.station.schedule.data.BoardScheduleData;
import dev.station.schedule.network.ClientboundOpenBoardScreenPacket;
import dev.station.schedule.network.ModNetwork;
import dev.station.schedule.registry.ModItems;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.Tag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.LevelAccessor;
import net.minecraft.world.level.LevelReader;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.EntityBlock;
import net.minecraft.world.level.block.HorizontalDirectionalBlock;
import net.minecraft.world.level.block.Mirror;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.DirectionProperty;
import net.minecraft.world.level.block.state.properties.EnumProperty;
import net.minecraft.world.level.block.state.properties.IntegerProperty;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.VoxelShape;
import net.minecraftforge.network.PacketDistributor;
import org.jetbrains.annotations.Nullable;

/**
 * Многоблочное вокзальное табло расписания поездов (4 блока в ширину × 2 блока в высоту).
 * Клик ПКМ «Пультом настройки табло» по любой секции открывает меню ввода своих поездов и станций.
 */
public class StationBoardBlock extends Block implements EntityBlock {
    public static final DirectionProperty FACING = HorizontalDirectionalBlock.FACING;
    public static final IntegerProperty PART_X = IntegerProperty.create("part_x", 0, ScheduleConstants.BOARD_BLOCKS_W - 1);
    public static final IntegerProperty PART_Y = IntegerProperty.create("part_y", 0, ScheduleConstants.BOARD_BLOCKS_H - 1);
    public static final EnumProperty<BoardMountType> MOUNT = EnumProperty.create("mount", BoardMountType.class);

    private static final VoxelShape SHAPE_NORTH = Block.box(0.0D, 0.0D, 10.5D, 16.0D, 16.0D, 16.0D);
    private static final VoxelShape SHAPE_SOUTH = Block.box(0.0D, 0.0D, 0.0D, 16.0D, 16.0D, 5.5D);
    private static final VoxelShape SHAPE_EAST  = Block.box(0.0D, 0.0D, 0.0D, 5.5D, 16.0D, 16.0D);
    private static final VoxelShape SHAPE_WEST  = Block.box(10.5D, 0.0D, 0.0D, 16.0D, 16.0D, 16.0D);

    private static final int[] CANDIDATE_OFFSETS = new int[]{1, 0, 2, 3};

    public StationBoardBlock(Properties properties) {
        super(properties);
        this.registerDefaultState(this.stateDefinition.any()
                .setValue(FACING, Direction.NORTH)
                .setValue(PART_X, 0)
                .setValue(PART_Y, 0)
                .setValue(MOUNT, BoardMountType.WALL));
    }

    /**
     * Направление слева направо вдоль экрана табло при взгляде на лицевую сторону.
     */
    public static Direction getRightDirection(Direction facing) {
        return BoardGeometry.getRightDirection(facing);
    }

    public static BlockPos getMasterPos(BlockPos pos, BlockState state) {
        return BoardGeometry.getMasterPos(
                pos,
                state.getValue(FACING),
                state.getValue(PART_X),
                state.getValue(PART_Y)
        );
    }

    public static BlockPos getPartPos(BlockPos masterPos, Direction facing, int partX, int partY) {
        return BoardGeometry.getPartPos(masterPos, facing, partX, partY);
    }

    public static BoardMountType computeMountForPart(LevelReader level, BlockPos partPos, int partY) {
        if (partY == 0) {
            return BoardMountType.WALL;
        }
        BlockState above1 = level.getBlockState(partPos.above());
        if (!above1.isAir() && !(above1.getBlock() instanceof StationBoardBlock)) {
            return BoardMountType.FLUSH;
        }
        BlockState above2 = level.getBlockState(partPos.above(2));
        if (above1.isAir() && !above2.isAir() && !(above2.getBlock() instanceof StationBoardBlock)) {
            return BoardMountType.RODS;
        }
        return BoardMountType.WALL;
    }

    @Override
    protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> builder) {
        builder.add(FACING, PART_X, PART_Y, MOUNT);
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

    @Nullable
    @Override
    public BlockState getStateForPlacement(BlockPlaceContext ctx) {
        Level level = ctx.getLevel();
        BlockPos clicked = ctx.getClickedPos();
        Direction facing = ctx.getHorizontalDirection().getOpposite();
        Direction right = getRightDirection(facing);

        for (int candidatePx : CANDIDATE_OFFSETS) {
            BlockPos candidateMaster = clicked.relative(right.getOpposite(), candidatePx);
            if (canPlaceMultiBlock(level, candidateMaster, facing, ctx)) {
                BoardMountType mount = computeMountForPart(level, clicked, 0);
                return this.defaultBlockState()
                        .setValue(FACING, facing)
                        .setValue(PART_X, candidatePx)
                        .setValue(PART_Y, 0)
                        .setValue(MOUNT, mount);
            }
        }

        if (!level.isClientSide && ctx.getPlayer() != null) {
            ctx.getPlayer().displayClientMessage(
                    Component.translatable("message.station_schedule.no_space").withStyle(ChatFormatting.RED),
                    true
            );
        }
        return null;
    }

    private static boolean canPlaceMultiBlock(Level level, BlockPos masterPos, Direction facing, BlockPlaceContext ctx) {
        for (int cx = 0; cx < ScheduleConstants.BOARD_BLOCKS_W; cx++) {
            for (int cy = 0; cy < ScheduleConstants.BOARD_BLOCKS_H; cy++) {
                BlockPos p = getPartPos(masterPos, facing, cx, cy);
                if (!level.isInWorldBounds(p) || !level.getBlockState(p).canBeReplaced(ctx)) {
                    return false;
                }
            }
        }
        return true;
    }

    @Override
    public void setPlacedBy(Level level, BlockPos pos, BlockState state, @Nullable LivingEntity placer, ItemStack stack) {
        super.setPlacedBy(level, pos, state, placer, stack);
        if (level.isClientSide) {
            return;
        }
        Direction facing = state.getValue(FACING);
        int placedPx = state.getValue(PART_X);
        int placedPy = state.getValue(PART_Y);
        BlockPos masterPos = getMasterPos(pos, state);

        for (int cx = 0; cx < ScheduleConstants.BOARD_BLOCKS_W; cx++) {
            for (int cy = 0; cy < ScheduleConstants.BOARD_BLOCKS_H; cy++) {
                if (cx == placedPx && cy == placedPy) {
                    continue;
                }
                BlockPos partPos = getPartPos(masterPos, facing, cx, cy);
                BoardMountType mount = computeMountForPart(level, partPos, cy);
                BlockState partState = state
                        .setValue(PART_X, cx)
                        .setValue(PART_Y, cy)
                        .setValue(MOUNT, mount);
                level.setBlock(partPos, partState, Block.UPDATE_ALL);
            }
        }

        // Если предмет содержал сохранённое расписание (BlockEntityTag), переносим его в masterPos
        CompoundTag itemTag = stack.getTag();
        if (itemTag != null && itemTag.contains("BlockEntityTag", Tag.TAG_COMPOUND)) {
            BlockEntity be = level.getBlockEntity(masterPos);
            if (be instanceof StationBoardBlockEntity boardBe) {
                boardBe.setScheduleData(BoardScheduleData.loadFromTag(itemTag.getCompound("BlockEntityTag")));
            }
        }
    }

    @Override
    public BlockState updateShape(
            BlockState state,
            Direction direction,
            BlockState neighborState,
            LevelAccessor level,
            BlockPos currentPos,
            BlockPos neighborPos
    ) {
        if (direction == Direction.UP && state.getValue(PART_Y) == 1) {
            return state.setValue(MOUNT, computeMountForPart(level, currentPos, 1));
        }
        return super.updateShape(state, direction, neighborState, level, currentPos, neighborPos);
    }

    @Override
    public void playerWillDestroy(Level level, BlockPos pos, BlockState state, Player player) {
        if (!level.isClientSide) {
            BlockPos masterPos = getMasterPos(pos, state);
            Direction facing = state.getValue(FACING);
            boolean brokeNonMaster = (state.getValue(PART_X) != 0 || state.getValue(PART_Y) != 0);

            if (brokeNonMaster && !player.isCreative()) {
                BlockState masterState = level.getBlockState(masterPos);
                if (masterState.is(this)) {
                    BlockEntity masterBe = level.getBlockEntity(masterPos);
                    Block.dropResources(masterState, level, masterPos, masterBe, player, player.getMainHandItem());
                }
            }

            for (int cx = 0; cx < ScheduleConstants.BOARD_BLOCKS_W; cx++) {
                for (int cy = 0; cy < ScheduleConstants.BOARD_BLOCKS_H; cy++) {
                    BlockPos partPos = getPartPos(masterPos, facing, cx, cy);
                    if (!partPos.equals(pos) && level.getBlockState(partPos).is(this)) {
                        level.setBlock(
                                partPos,
                                Blocks.AIR.defaultBlockState(),
                                Block.UPDATE_ALL | Block.UPDATE_SUPPRESS_DROPS
                        );
                    }
                }
            }
        }
        super.playerWillDestroy(level, pos, state, player);
    }

    @Override
    public void onRemove(BlockState state, Level level, BlockPos pos, BlockState newState, boolean isMoving) {
        if (!state.is(newState.getBlock()) && !level.isClientSide) {
            BlockPos masterPos = getMasterPos(pos, state);
            Direction facing = state.getValue(FACING);
            for (int cx = 0; cx < ScheduleConstants.BOARD_BLOCKS_W; cx++) {
                for (int cy = 0; cy < ScheduleConstants.BOARD_BLOCKS_H; cy++) {
                    BlockPos partPos = getPartPos(masterPos, facing, cx, cy);
                    if (!partPos.equals(pos)) {
                        BlockState other = level.getBlockState(partPos);
                        if (other.is(this) && getMasterPos(partPos, other).equals(masterPos)) {
                            level.setBlock(
                                    partPos,
                                    Blocks.AIR.defaultBlockState(),
                                    Block.UPDATE_ALL | Block.UPDATE_SUPPRESS_DROPS
                            );
                        }
                    }
                }
            }
        }
        super.onRemove(state, level, pos, newState, isMoving);
    }

    @Override
    public InteractionResult use(
            BlockState state,
            Level level,
            BlockPos pos,
            Player player,
            InteractionHand hand,
            BlockHitResult hit
    ) {
        boolean hasRemote = player.getMainHandItem().is(ModItems.SCHEDULE_REMOTE.get())
                || player.getOffhandItem().is(ModItems.SCHEDULE_REMOTE.get());

        if (hasRemote) {
            if (!level.isClientSide && player instanceof ServerPlayer serverPlayer) {
                BlockPos masterPos = getMasterPos(pos, state);
                BlockEntity be = level.getBlockEntity(masterPos);
                if (be instanceof StationBoardBlockEntity boardBe) {
                    ModNetwork.CHANNEL.send(
                            PacketDistributor.PLAYER.with(() -> serverPlayer),
                            new ClientboundOpenBoardScreenPacket(masterPos, boardBe.getScheduleData())
                    );
                }
            }
            return InteractionResult.sidedSuccess(level.isClientSide);
        }

        if (hand == InteractionHand.MAIN_HAND) {
            if (!level.isClientSide) {
                player.displayClientMessage(
                        Component.translatable("message.station_schedule.need_remote").withStyle(ChatFormatting.GOLD),
                        true
                );
            }
            return InteractionResult.sidedSuccess(level.isClientSide);
        }

        return InteractionResult.PASS;
    }

    @Nullable
    @Override
    public BlockEntity newBlockEntity(BlockPos pos, BlockState state) {
        if (state.getValue(PART_X) == 0 && state.getValue(PART_Y) == 0) {
            return new StationBoardBlockEntity(pos, state);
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
}
