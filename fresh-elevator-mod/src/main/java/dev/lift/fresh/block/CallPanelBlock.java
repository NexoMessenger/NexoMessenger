package dev.lift.fresh.block;

import dev.lift.fresh.FreshLift;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.LevelReader;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BaseEntityBlock;
import net.minecraft.world.level.block.RenderShape;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.BlockEntityTicker;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.Shapes;
import net.minecraft.world.phys.shapes.VoxelShape;
import org.jetbrains.annotations.Nullable;

/** Panel faces north. The floor rail is one block directly behind it. */
public final class CallPanelBlock extends BaseEntityBlock {
    private static final VoxelShape SHAPE = Shapes.or(box(4,0,13,12,16,16), box(5,1,12,11,5,13), box(5,6,12,11,10,13), box(5,11,12,11,15,13));
    public CallPanelBlock(Properties properties) { super(properties); }
    @Override public boolean canSurvive(BlockState state, LevelReader level, BlockPos pos) {
        return Block.canSupportCenter(level, pos.south(), Direction.NORTH);
    }
    @Nullable @Override public BlockState getStateForPlacement(BlockPlaceContext context) {
        return context.getClickedFace() == Direction.NORTH && defaultBlockState().canSurvive(context.getLevel(), context.getClickedPos()) ? defaultBlockState() : null;
    }
    @Override public RenderShape getRenderShape(BlockState state) { return RenderShape.MODEL; }
    @Override public VoxelShape getShape(BlockState state, BlockGetter level, BlockPos pos, CollisionContext context) { return SHAPE; }
    @Nullable @Override public BlockEntity newBlockEntity(BlockPos pos, BlockState state) { return new CallPanelEntity(pos, state); }
    @Nullable @Override public <T extends BlockEntity> BlockEntityTicker<T> getTicker(Level level, BlockState state, BlockEntityType<T> type) {
        return level.isClientSide ? null : createTickerHelper(type, FreshLift.CALL_PANEL_ENTITY.get(), CallPanelEntity::tick);
    }
    @Override public InteractionResult use(BlockState state, Level level, BlockPos pos, Player player, InteractionHand hand, BlockHitResult hit) {
        if (hit.getDirection() != Direction.NORTH) return InteractionResult.PASS;
        int direction = PanelButtons.direction(hit.getLocation().x - pos.getX(), hit.getLocation().y - pos.getY());
        if (direction == 0) return InteractionResult.PASS;
        if (level.isClientSide) return InteractionResult.SUCCESS;
        BlockEntity entity = level.getBlockEntity(pos);
        boolean called = entity instanceof CallPanelEntity panel && panel.call(direction);
        if (!called) player.displayClientMessage(Component.literal("Нет доступного этажа в этом направлении, кабина занята или путь прерван."), true);
        else player.displayClientMessage(Component.literal(direction > 0 ? "Вызов: вверх" : "Вызов: вниз"), true);
        return InteractionResult.CONSUME;
    }
}
