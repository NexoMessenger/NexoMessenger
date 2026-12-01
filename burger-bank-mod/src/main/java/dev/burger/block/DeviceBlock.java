package dev.burger.block;

import dev.burger.BankCard;
import dev.burger.data.RestaurantActions;
import dev.burger.menu.DeviceMenu;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.SimpleMenuProvider;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.VoxelShape;
import net.minecraft.world.level.LevelAccessor;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.HorizontalDirectionalBlock;
import net.minecraft.world.level.block.Mirror;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.level.block.state.properties.DoubleBlockHalf;
import net.minecraft.world.level.block.state.properties.EnumProperty;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraftforge.network.NetworkHooks;
import org.jetbrains.annotations.Nullable;

public final class DeviceBlock extends HorizontalDirectionalBlock {
    public enum Kind { ATM, KIOSK, PAYMENT, PICKUP }
    public static final EnumProperty<DoubleBlockHalf> HALF=BlockStateProperties.DOUBLE_BLOCK_HALF;
    private final Kind kind;private final boolean tall;
    public DeviceBlock(Properties p,Kind kind,boolean tall){super(p);this.kind=kind;this.tall=tall;registerDefaultState(stateDefinition.any().setValue(FACING,Direction.NORTH).setValue(HALF,DoubleBlockHalf.LOWER));}
    public Kind kind(){return kind;}
    @Override public VoxelShape getShape(BlockState state,BlockGetter level,BlockPos pos,CollisionContext context){
        if(kind!=Kind.ATM)return super.getShape(state,level,pos,context);
        return switch(state.getValue(FACING)){
            case EAST -> box(1,0,1,15,16,16);
            case SOUTH -> box(0,0,1,15,16,15);
            case WEST -> box(1,0,0,15,16,15);
            default -> box(1,0,1,16,16,15);
        };
    }
    @Override protected void createBlockStateDefinition(StateDefinition.Builder<Block,BlockState> builder){builder.add(FACING,HALF);}
    @Override public BlockState getStateForPlacement(BlockPlaceContext c){BlockPos p=c.getClickedPos();if(tall&&(p.getY()>=c.getLevel().getMaxBuildHeight()-1||!c.getLevel().getBlockState(p.above()).canBeReplaced(c)))return null;return defaultBlockState().setValue(FACING,c.getHorizontalDirection().getOpposite());}
    @Override public void setPlacedBy(Level l,BlockPos p,BlockState s,@Nullable LivingEntity placer,ItemStack stack){if(tall)l.setBlock(p.above(),s.setValue(HALF,DoubleBlockHalf.UPPER),Block.UPDATE_ALL);}
    @Override public BlockState updateShape(BlockState s,Direction direction,BlockState neighbor,LevelAccessor level,BlockPos pos,BlockPos neighborPos){
        if(tall){DoubleBlockHalf h=s.getValue(HALF);if(direction==(h==DoubleBlockHalf.LOWER?Direction.UP:Direction.DOWN)&&(!neighbor.is(this)||neighbor.getValue(HALF)==h||neighbor.getValue(FACING)!=s.getValue(FACING)))return Blocks.AIR.defaultBlockState();}
        return super.updateShape(s,direction,neighbor,level,pos,neighborPos);
    }
    public static BlockPos base(BlockPos pos,BlockState state){return state.getValue(HALF)==DoubleBlockHalf.UPPER?pos.below():pos;}
    @Override public InteractionResult use(BlockState s,Level level,BlockPos pos,Player player,InteractionHand hand,BlockHitResult hit){
        if(level.isClientSide)return InteractionResult.SUCCESS;
        if(!(player instanceof ServerPlayer p)||player.isSpectator())return InteractionResult.CONSUME;
        BlockPos origin=base(pos,s);
        if(kind==Kind.PAYMENT)RestaurantActions.pay(p,origin);
        // The reader is on the lower half. The upper screen always opens the menu,
        // even while a card is held. The existing separate payment block still works.
        else if(kind==Kind.KIOSK && s.getValue(HALF)==DoubleBlockHalf.LOWER && BankCard.valid(p))RestaurantActions.pay(p,origin);
        else if(kind==Kind.PICKUP)RestaurantActions.pickup(p);
        else NetworkHooks.openScreen(p,new SimpleMenuProvider((id,inv,who)->new DeviceMenu(id,inv,origin,kind),Component.translatable("menu.burger_bank."+(kind==Kind.ATM?"atm":"kiosk"))),buf->{buf.writeBlockPos(origin);buf.writeVarInt(kind.ordinal());});
        return InteractionResult.CONSUME;
    }
    @Override public void playerWillDestroy(Level l,BlockPos pos,BlockState s,Player player){
        if(tall&&!l.isClientSide&&player.isCreative()&&s.getValue(HALF)==DoubleBlockHalf.UPPER){BlockPos below=pos.below();BlockState other=l.getBlockState(below);if(other.is(this)&&other.getValue(HALF)==DoubleBlockHalf.LOWER)l.setBlock(below,Blocks.AIR.defaultBlockState(),Block.UPDATE_ALL|Block.UPDATE_SUPPRESS_DROPS);}
        super.playerWillDestroy(l,pos,s,player);
    }
    @Override public BlockState rotate(BlockState s,Rotation r){return s.setValue(FACING,r.rotate(s.getValue(FACING)));}
    @Override public BlockState mirror(BlockState s,Mirror m){return s.rotate(m.getRotation(s.getValue(FACING)));}
}
