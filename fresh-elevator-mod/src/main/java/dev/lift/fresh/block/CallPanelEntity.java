package dev.lift.fresh.block;

import dev.lift.fresh.FreshLift;
import dev.lift.fresh.entity.CabinEntity;
import dev.lift.fresh.entity.Shaft;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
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
import java.util.List;

public final class CallPanelEntity extends BlockEntity {
    private int displayFloor;
    public CallPanelEntity(BlockPos pos, BlockState state) { super(FreshLift.CALL_PANEL_ENTITY.get(), pos, state); }
    public int displayFloor() { return displayFloor; }

    @Nullable public static CabinEntity findCabin(ServerLevel level, BlockPos panelPos) {
        // Panel is mounted on the front wall one block left of the rail column.
        BlockPos rail = panelPos.east().south();
        int x0 = rail.getX() + 1, z0 = rail.getZ();
        if (!Shaft.floorAt(level, x0, z0, rail.getY())) return null;
        AABB area = new AABB(x0, level.getMinBuildHeight(), z0, x0 + 2, level.getMaxBuildHeight(), z0 + 2);
        List<CabinEntity> cabins = level.getEntitiesOfClass(CabinEntity.class, area, c -> c.shaftX() == x0 && c.shaftZ() == z0);
        return cabins.size() == 1 ? cabins.get(0) : null;
    }
    public boolean call(int direction) {
        if (!(level instanceof ServerLevel server) || (direction != 1 && direction != -1)) return false;
        CabinEntity cabin = findCabin(server, worldPosition);
        return cabin != null && cabin.requestCall(worldPosition.getY(), direction);
    }
    public static void tick(Level level, BlockPos pos, BlockState state, CallPanelEntity panel) {
        if (!(level instanceof ServerLevel server) || level.getGameTime() % 10 != 0) return;
        CabinEntity cabin = findCabin(server, pos);
        int floor = cabin == null ? 0 : cabin.floorNumber();
        if (panel.displayFloor != floor) {
            panel.displayFloor = floor;
            panel.setChanged();
            level.sendBlockUpdated(pos, state, state, Block.UPDATE_CLIENTS);
        }
    }
    @Override protected void saveAdditional(CompoundTag tag) { super.saveAdditional(tag); tag.putInt("Floor", displayFloor); }
    @Override public void load(CompoundTag tag) { super.load(tag); displayFloor = tag.getInt("Floor"); }
    @Override public CompoundTag getUpdateTag() { CompoundTag tag = new CompoundTag(); tag.putInt("Floor", displayFloor); return tag; }
    @Override public void handleUpdateTag(CompoundTag tag) { displayFloor = tag.getInt("Floor"); }
    @Nullable @Override public Packet<ClientGamePacketListener> getUpdatePacket() { return ClientboundBlockEntityDataPacket.create(this); }
}
