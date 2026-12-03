package dev.airportbaggage;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.Connection;
import net.minecraft.network.protocol.game.ClientGamePacketListener;
import net.minecraft.network.protocol.game.ClientboundBlockEntityDataPacket;
import net.minecraft.world.Containers;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import net.minecraftforge.common.capabilities.ForgeCapabilities;
import net.minecraftforge.items.ItemHandlerHelper;
import org.jetbrains.annotations.Nullable;

/** A segment owns at most one actual ItemStack; only the server mutates it. */
public final class BaggageEntity extends BlockEntity {
    public static final int TRAVEL_TICKS=12;
    private ItemStack payload=ItemStack.EMPTY;
    private long startedAt;
    public BaggageEntity(BlockPos pos,BlockState state) { super(AirportBaggage.BELT_ENTITY.get(),pos,state); }
    public boolean isEmpty() { return payload.isEmpty(); }
    public ItemStack getPayload() { return payload.copy(); }
    public boolean accept(ItemStack item) {
        if(level==null || level.isClientSide || !isEmpty() || item.isEmpty() || item.getCount()!=1 || !item.is(AirportBaggage.SUITCASE.get())) return false;
        payload=item.copy(); startedAt=level.getGameTime(); changed(); return true;
    }
    public void take() { payload=ItemStack.EMPTY; changed(); }
    private void changed() { setChanged(); if(level!=null && !level.isClientSide) level.sendBlockUpdated(worldPosition,getBlockState(),getBlockState(),3); }
    public float progress(float partial) { return level==null || isEmpty()?0:Math.max(0,Math.min(1,(level.getGameTime()+partial-startedAt)/TRAVEL_TICKS)); }
    public static void tick(Level level,BlockPos pos,BlockState state,BaggageEntity self) {
        if(self.isEmpty() || level.getGameTime()-self.startedAt<TRAVEL_TICKS) return;
        Direction dir=state.getValue(BaggageBelt.FACING);
        BlockPos next=pos.relative(dir);
        if(((BaggageBelt)state.getBlock()).isSlope()) next=next.below();
        if(!level.hasChunkAt(next)) return;
        BlockEntity target=level.getBlockEntity(next);
        if(target instanceof BaggageEntity belt) {
            // Any entry direction allows corners and feeder merges; destination's
            // own facing determines the next step. Occupancy prevents overwrites.
            if(belt.accept(self.payload)) self.take();
            return;
        }
        if(target==null) return;
        target.getCapability(ForgeCapabilities.ITEM_HANDLER,dir.getOpposite()).ifPresent(handler->{
            if(!ItemHandlerHelper.insertItemStacked(handler,self.payload.copy(),true).isEmpty()) return;
            if(ItemHandlerHelper.insertItemStacked(handler,self.payload.copy(),false).isEmpty()) self.take();
        });
    }
    public void dropContents() {
        if(level!=null && !level.isClientSide && !isEmpty()) {
            Containers.dropItemStack(level,worldPosition.getX()+.5,worldPosition.getY()+.5,worldPosition.getZ()+.5,payload);
            payload=ItemStack.EMPTY; setChanged();
        }
    }
    @Override public AABB getRenderBoundingBox() { return new AABB(worldPosition).inflate(2); }
    @Override protected void saveAdditional(CompoundTag tag) { super.saveAdditional(tag); if(!isEmpty()) tag.put("Payload",payload.save(new CompoundTag())); tag.putLong("StartedAt",startedAt); }
    @Override public void load(CompoundTag tag) { super.load(tag); payload=tag.contains("Payload")?ItemStack.of(tag.getCompound("Payload")):ItemStack.EMPTY; startedAt=tag.getLong("StartedAt"); }
    @Override public CompoundTag getUpdateTag() { return saveWithoutMetadata(); }
    @Nullable @Override public ClientboundBlockEntityDataPacket getUpdatePacket() { return ClientboundBlockEntityDataPacket.create(this); }
    @Override public void onDataPacket(Connection net,ClientboundBlockEntityDataPacket packet) { if(packet.getTag()!=null) load(packet.getTag()); }
}
