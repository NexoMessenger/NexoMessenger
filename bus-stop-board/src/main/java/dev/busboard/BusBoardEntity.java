package dev.busboard;

import com.mojang.logging.LogUtils;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.Tag;
import net.minecraft.network.Connection;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.game.ClientGamePacketListener;
import net.minecraft.network.protocol.game.ClientboundBlockEntityDataPacket;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import org.jetbrains.annotations.Nullable;
import java.util.ArrayList;
import java.util.List;

public final class BusBoardEntity extends BlockEntity {
    private static BusMtrReader reader;
    private static long lastWarning;
    private BoardSnapshot snapshot = new BoardSnapshot("ОЖИДАНИЕ ДАННЫХ",List.of());
    public BusBoardEntity(BlockPos pos,BlockState state) { super(BusBoardMod.ENTITY.get(),pos,state); }
    public BoardSnapshot snapshot() { return snapshot; }

    public static void tickServer(Level level,BlockPos pos,BlockState state,BusBoardEntity entity) {
        if (level.isClientSide || (level.getGameTime()+Math.floorMod(pos.asLong(),20))%20!=0) return;
        try {
            if (reader==null) reader=new BusMtrReader();
            entity.updateSnapshot(reader.read(level,pos,System.currentTimeMillis()));
        } catch (Exception | LinkageError error) {
            entity.updateSnapshot(new BoardSnapshot("НЕТ ДАННЫХ MTR",List.of()));
            long now=System.currentTimeMillis();
            if (now-lastWarning>60_000) { LogUtils.getLogger().warn("Bus board: MTR unavailable or incompatible",error); lastWarning=now; }
        }
    }
    public void updateSnapshot(BoardSnapshot next) {
        if (level==null || level.isClientSide || next.equals(snapshot)) return;
        snapshot=next;
        level.sendBlockUpdated(worldPosition,getBlockState(),getBlockState(),Block.UPDATE_CLIENTS);
    }
    @Override public CompoundTag getUpdateTag() {
        CompoundTag tag=new CompoundTag(); tag.putString("Status",snapshot.status()); ListTag rows=new ListTag();
        for (BoardSnapshot.Row row:snapshot.rows()) { CompoundTag r=new CompoundTag();r.putString("Route",row.route());r.putString("Destination",row.destination());r.putString("Wait",row.waiting());rows.add(r); }
        tag.put("Rows",rows);return tag;
    }
    @Override public void handleUpdateTag(CompoundTag tag) {
        List<BoardSnapshot.Row> rows=new ArrayList<>(); ListTag list=tag.getList("Rows",Tag.TAG_COMPOUND);
        for(int i=0;i<Math.min(4,list.size());i++) { CompoundTag r=list.getCompound(i);rows.add(new BoardSnapshot.Row(r.getString("Route"),r.getString("Destination"),r.getString("Wait"))); }
        snapshot=new BoardSnapshot(tag.getString("Status"),rows);
    }
    @Nullable @Override public Packet<ClientGamePacketListener> getUpdatePacket() { return ClientboundBlockEntityDataPacket.create(this); }
    @Override public void onDataPacket(Connection net,ClientboundBlockEntityDataPacket packet) { if(packet.getTag()!=null) handleUpdateTag(packet.getTag()); }
}
