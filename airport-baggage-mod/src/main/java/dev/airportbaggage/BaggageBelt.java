package dev.airportbaggage;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BaseEntityBlock;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Mirror;
import net.minecraft.world.level.block.RenderShape;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.BlockEntityTicker;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.level.block.state.properties.DirectionProperty;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.VoxelShape;
import org.jetbrains.annotations.Nullable;

public final class BaggageBelt extends BaseEntityBlock {
    public static final DirectionProperty FACING=BlockStateProperties.HORIZONTAL_FACING;
    private final boolean slope,curtain;
    public BaggageBelt(Properties properties,boolean slope,boolean curtain) {
        super(properties); this.slope=slope; this.curtain=curtain;
        registerDefaultState(stateDefinition.any().setValue(FACING,Direction.SOUTH));
    }
    public boolean isSlope() { return slope; }
    public boolean isCurtain() { return curtain; }
    @Override protected void createBlockStateDefinition(StateDefinition.Builder<Block,BlockState> b) { b.add(FACING); }
    @Nullable @Override public BlockState getStateForPlacement(BlockPlaceContext ctx) { return defaultBlockState().setValue(FACING,ctx.getHorizontalDirection()); }
    @Override public BlockState rotate(BlockState s,Rotation r) { return s.setValue(FACING,r.rotate(s.getValue(FACING))); }
    @Override public BlockState mirror(BlockState s,Mirror m) { return s.rotate(m.getRotation(s.getValue(FACING))); }
    @Override public RenderShape getRenderShape(BlockState state) { return RenderShape.MODEL; }
    @Override public VoxelShape getShape(BlockState s,BlockGetter l,BlockPos p,CollisionContext c) { return Block.box(0,0,0,16,4,16); }
    @Nullable @Override public BlockEntity newBlockEntity(BlockPos p,BlockState s) { return new BaggageEntity(p,s); }
    @Nullable @Override public <T extends BlockEntity> BlockEntityTicker<T> getTicker(Level l,BlockState s,BlockEntityType<T> t) {
        return l.isClientSide ? null : createTickerHelper(t,AirportBaggage.BELT_ENTITY.get(),BaggageEntity::tick);
    }
    @Override public InteractionResult use(BlockState state,Level level,BlockPos pos,Player player,InteractionHand hand,BlockHitResult hit) {
        if(level.isClientSide) return InteractionResult.SUCCESS;
        if(!(level.getBlockEntity(pos) instanceof BaggageEntity belt)) return InteractionResult.PASS;
        ItemStack held=player.getItemInHand(hand);
        if(held.is(AirportBaggage.SUITCASE.get())) {
            ItemStack one=held.copy(); one.setCount(1);
            if(belt.accept(one)) held.shrink(1);
            else player.displayClientMessage(net.minecraft.network.chat.Component.literal("Лента занята"),true);
            return InteractionResult.CONSUME;
        }
        if(held.isEmpty() && !belt.isEmpty()) {
            ItemStack copy=belt.getPayload();
            if(player.getInventory().add(copy)) belt.take();
            else player.displayClientMessage(net.minecraft.network.chat.Component.literal("В инвентаре нет места"),true);
            return InteractionResult.CONSUME;
        }
        return InteractionResult.PASS;
    }
    @Override public void onRemove(BlockState state,Level level,BlockPos pos,BlockState next,boolean moving) {
        if(!state.is(next.getBlock()) && !level.isClientSide && level.getBlockEntity(pos) instanceof BaggageEntity be) be.dropContents();
        super.onRemove(state,level,pos,next,moving);
    }
}
