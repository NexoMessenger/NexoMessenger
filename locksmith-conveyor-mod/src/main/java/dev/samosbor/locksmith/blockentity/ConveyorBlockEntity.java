package dev.samosbor.locksmith.blockentity;

import dev.samosbor.locksmith.block.ConveyorBlock;
import dev.samosbor.locksmith.registry.ModBlockEntities;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.Connection;
import net.minecraft.network.protocol.game.ClientGamePacketListener;
import net.minecraft.network.protocol.game.ClientboundBlockEntityDataPacket;
import net.minecraft.network.protocol.Packet;
import net.minecraft.world.Containers;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraftforge.common.capabilities.ForgeCapabilities;
import net.minecraftforge.items.ItemHandlerHelper;
import org.jetbrains.annotations.Nullable;

/** Each segment owns at most one real item. No ephemeral item entities or phantom boxes. */
public final class ConveyorBlockEntity extends BlockEntity {
    public static final int TRAVEL_TICKS = 24;
    private ItemStack payload = ItemStack.EMPTY;
    private long startedAt;
    public ConveyorBlockEntity(BlockPos pos, BlockState state) { super(ModBlockEntities.CONVEYOR_BE.get(), pos, state); }
    public boolean isEmpty() { return payload.isEmpty(); }
    public ItemStack getPayload() { return payload.copy(); }
    public boolean accept(ItemStack stack) {
        if (level == null || level.isClientSide || !isEmpty() || stack.isEmpty() || stack.getCount()!=1) return false;
        payload=stack.copy(); startedAt=level.getGameTime(); changedAndSync(); return true;
    }
    public void revokeAccepted() { payload=ItemStack.EMPTY; changedAndSync(); }
    public float visualProgress(float partialTick) {
        if (level == null || payload.isEmpty()) return 0;
        return Math.max(0, Math.min(1, (level.getGameTime() + partialTick - startedAt) / TRAVEL_TICKS));
    }
    private void changedAndSync() {
        setChanged(); if (level != null && !level.isClientSide) level.sendBlockUpdated(worldPosition, getBlockState(), getBlockState(), 3);
    }
    public static void serverTick(Level level, BlockPos pos, BlockState state, ConveyorBlockEntity self) {
        if (self.isEmpty() || level.getGameTime()-self.startedAt < TRAVEL_TICKS) return;
        Direction dir=state.getValue(ConveyorBlock.FACING);
        BlockPos next=pos.relative(dir);
        // Do not load new chunks to chase a route or use an unloaded inventory.
        if (!level.hasChunkAt(next)) return;
        BlockEntity target=level.getBlockEntity(next);
        if (target instanceof ConveyorBlockEntity conveyor) {
            if (target.getBlockState().getValue(ConveyorBlock.FACING) != dir || !conveyor.isEmpty()) return;
            if (conveyor.accept(self.payload)) { self.payload=ItemStack.EMPTY; self.changedAndSync(); }
            return;
        }
        if (target == null) return;
        target.getCapability(ForgeCapabilities.ITEM_HANDLER, dir.getOpposite()).ifPresent(handler -> {
            // Simulate the whole single-item insert; never consume a blocked package.
            if (!ItemHandlerHelper.insertItemStacked(handler, self.payload.copy(), true).isEmpty()) return;
            ItemStack remainder=ItemHandlerHelper.insertItemStacked(handler, self.payload.copy(), false);
            if (remainder.isEmpty()) { self.payload=ItemStack.EMPTY; self.changedAndSync(); }
        });
    }
    public void dropContents() {
        if (level != null && !level.isClientSide && !payload.isEmpty()) {
            Containers.dropItemStack(level, worldPosition.getX()+.5, worldPosition.getY()+.5, worldPosition.getZ()+.5, payload);
            payload=ItemStack.EMPTY; setChanged();
        }
    }
    @Override public AABB getRenderBoundingBox() { return new AABB(worldPosition).inflate(2); }
    @Override protected void saveAdditional(CompoundTag tag) {
        super.saveAdditional(tag); if (!payload.isEmpty()) tag.put("Payload",payload.save(new CompoundTag()));
        tag.putLong("StartedAt",startedAt);
    }
    @Override public void load(CompoundTag tag) { super.load(tag); payload=tag.contains("Payload") ? ItemStack.of(tag.getCompound("Payload")) : ItemStack.EMPTY; startedAt=tag.getLong("StartedAt"); }
    @Override public CompoundTag getUpdateTag() { return saveWithoutMetadata(); }
    @Nullable @Override public Packet<ClientGamePacketListener> getUpdatePacket() { return ClientboundBlockEntityDataPacket.create(this); }
    @Override public void onDataPacket(Connection net, ClientboundBlockEntityDataPacket packet) { if (packet.getTag()!=null) load(packet.getTag()); }
}
