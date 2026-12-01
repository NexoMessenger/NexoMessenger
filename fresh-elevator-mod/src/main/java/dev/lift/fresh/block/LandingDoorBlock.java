package dev.lift.fresh.block;

import dev.lift.fresh.FreshLift;
import dev.lift.fresh.entity.CabinEntity;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.BooleanProperty;
import net.minecraft.world.level.block.state.properties.IntegerProperty;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.Shapes;
import net.minecraft.world.phys.shapes.VoxelShape;
import org.jetbrains.annotations.Nullable;

/** North-facing landing door: two blocks wide, three high, in front of the shaft.
 * Its six parts close unless the unique cabin is stopped at this floor with doors open. */
public final class LandingDoorBlock extends Block {
    public static final IntegerProperty PART = IntegerProperty.create("part",0,5);
    public static final BooleanProperty OPEN = BooleanProperty.create("open");
    public LandingDoorBlock(Properties properties){super(properties);registerDefaultState(stateDefinition.any().setValue(PART,0).setValue(OPEN,false));}
    @Override protected void createBlockStateDefinition(StateDefinition.Builder<Block,BlockState> b){b.add(PART,OPEN);}
    private static BlockPos anchor(BlockPos p,int part){return p.offset(-(part%2),-(part/2),0);}
    private static BlockPos piece(BlockPos base,int part){return base.offset(part%2,part/2,0);}
    @Nullable @Override public BlockState getStateForPlacement(BlockPlaceContext c){
        BlockPos base=c.getClickedPos();
        for(int part=0;part<6;part++){
            BlockPos p=piece(base,part);
            if(p.getY()>=c.getLevel().getMaxBuildHeight() || !c.getLevel().getBlockState(p).canBeReplaced(c))return null;
        }
        return defaultBlockState();
    }
    @Override public void setPlacedBy(Level l,BlockPos p,BlockState s,@Nullable LivingEntity placer,ItemStack stack){
        if(l.isClientSide)return;
        for(int part=1;part<6;part++)l.setBlock(piece(p,part),s.setValue(PART,part),Block.UPDATE_ALL);
        l.scheduleTick(p,this,1);
    }
    @Override public void onRemove(BlockState old,Level level,BlockPos pos,BlockState replacement,boolean moved){
        if(!old.is(replacement.getBlock())&&!level.isClientSide){
            BlockPos base=anchor(pos,old.getValue(PART));
            for(int i=0;i<6;i++){
                BlockPos p=piece(base,i);if(p.equals(pos))continue;
                BlockState s=level.getBlockState(p);
                if(s.is(this)&&s.getValue(PART)==i)level.setBlock(p,Blocks.AIR.defaultBlockState(),Block.UPDATE_ALL|Block.UPDATE_SUPPRESS_DROPS);
            }
        }
        super.onRemove(old,level,pos,replacement,moved);
    }
    @Override public VoxelShape getShape(BlockState s,BlockGetter l,BlockPos p,CollisionContext c){return Block.box(0,0,0,16,16,3);}
    @Override public VoxelShape getCollisionShape(BlockState s,BlockGetter l,BlockPos p,CollisionContext c){return s.getValue(OPEN)?Shapes.empty():Block.box(0,0,0,16,16,3);}
    @Override public void tick(BlockState state,ServerLevel level,BlockPos base,RandomSource random){
        if(state.getValue(PART)!=0)return;
        for(int i=0;i<6;i++){
            BlockState part=level.getBlockState(piece(base,i));
            if(!part.is(this)||part.getValue(PART)!=i){level.destroyBlock(base,true);return;}
        }
        int x=base.getX(),y=base.getY(),z=base.getZ()+1;
        AABB area=new AABB(x,y-0.1,z,x+2,y+3,z+2);
        var cabins=level.getEntitiesOfClass(CabinEntity.class,area,c->c.shaftX()==x&&c.shaftZ()==z&&Math.abs(c.getY()-y)<0.001);
        boolean open=cabins.size()==1&&cabins.get(0).canExit()&&cabins.get(0).doorsOpen();
        for(int i=0;i<6;i++){
            BlockPos p=piece(base,i);BlockState s=level.getBlockState(p);
            if(s.getValue(OPEN)!=open)level.setBlock(p,s.setValue(OPEN,open),Block.UPDATE_ALL);
        }
        level.scheduleTick(base,this,5);
    }
}
