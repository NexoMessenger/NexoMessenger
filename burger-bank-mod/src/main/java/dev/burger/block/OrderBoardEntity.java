package dev.burger.block;

import dev.burger.BurgerMod;
import dev.burger.data.RestaurantData;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.Connection;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.game.ClientGamePacketListener;
import net.minecraft.network.protocol.game.ClientboundBlockEntityDataPacket;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import org.jetbrains.annotations.Nullable;
import java.util.ArrayList;
import java.util.List;

public final class OrderBoardEntity extends BlockEntity {
    private String cooking="—",ready="—";
    public OrderBoardEntity(BlockPos pos,BlockState state){super(BurgerMod.BOARD_ENTITY.get(),pos,state);}
    public String cooking(){return cooking;}public String ready(){return ready;}
    public static void tick(Level level,BlockPos pos,BlockState state,OrderBoardEntity board){
        if(!(level instanceof ServerLevel sl)||level.getGameTime()%20!=0)return;
        long now=sl.getServer().overworld().getGameTime();List<String> a=new ArrayList<>(),b=new ArrayList<>();
        for(var o:RestaurantData.get(sl).orders()){
            List<String> target=o.readyTick()>now?a:b;if(target.size()<4)target.add("№"+o.number());
        }
        String cooking=a.isEmpty()?"—":String.join(" ",a),ready=b.isEmpty()?"—":String.join(" ",b);
        if(!board.cooking.equals(cooking)||!board.ready.equals(ready)){board.cooking=cooking;board.ready=ready;board.setChanged();level.sendBlockUpdated(pos,state,state,Block.UPDATE_CLIENTS);}
    }
    @Override protected void saveAdditional(CompoundTag t){super.saveAdditional(t);t.putString("Cooking",cooking);t.putString("Ready",ready);}
    @Override public void load(CompoundTag t){super.load(t);cooking=t.getString("Cooking");ready=t.getString("Ready");}
    @Override public CompoundTag getUpdateTag(){CompoundTag t=new CompoundTag();t.putString("Cooking",cooking);t.putString("Ready",ready);return t;}
    @Override public void handleUpdateTag(CompoundTag t){cooking=t.getString("Cooking");ready=t.getString("Ready");}
    // Explicitly apply subsequent block-entity updates as well as the initial chunk tag.
    @Override public void onDataPacket(Connection connection,ClientboundBlockEntityDataPacket packet){
        CompoundTag tag=packet.getTag();if(tag!=null)handleUpdateTag(tag);
    }
    @Nullable @Override public Packet<ClientGamePacketListener> getUpdatePacket(){return ClientboundBlockEntityDataPacket.create(this);}
    @Override public AABB getRenderBoundingBox(){return new AABB(worldPosition).inflate(.5,0,.5);}
}
