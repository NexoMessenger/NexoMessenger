package dev.elevator.modern.block;

import dev.elevator.modern.ElevatorConstants;
import dev.elevator.modern.ModernElevatorMod;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.game.ClientGamePacketListener;
import net.minecraft.network.protocol.game.ClientboundBlockEntityDataPacket;
import net.minecraft.util.Mth;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import org.jetbrains.annotations.Nullable;

public class ElevatorPortalBlockEntity extends BlockEntity {
    private int displayedFloor = 1;
    private int moveDir = 0;
    private float targetDoorOpen = 0.0F;

    public float clientDoorOpen = 0.0F;
    public float prevClientDoorOpen = 0.0F;

    public ElevatorPortalBlockEntity(BlockPos pos, BlockState state) {
        super(ModernElevatorMod.ELEVATOR_PORTAL_BE.get(), pos, state);
    }

    public static void clientTick(Level level, BlockPos pos, BlockState state, ElevatorPortalBlockEntity be) {
        be.prevClientDoorOpen = be.clientDoorOpen;
        float diff = be.targetDoorOpen - be.clientDoorOpen;
        if (Math.abs(diff) <= ElevatorConstants.DOOR_SPEED_PER_TICK) {
            be.clientDoorOpen = be.targetDoorOpen;
        } else {
            be.clientDoorOpen += Math.signum(diff) * ElevatorConstants.DOOR_SPEED_PER_TICK;
        }
    }

    public float getLerpedDoorOpen(float partialTick) {
        return Mth.lerp(partialTick, this.prevClientDoorOpen, this.clientDoorOpen);
    }

    public int getDisplayedFloor() {
        return displayedFloor;
    }

    public int getMoveDir() {
        return moveDir;
    }

    public void updateFromCabin(int floor, int dir, float doorOpen) {
        float clampedDoor = Mth.clamp(doorOpen, 0.0F, 1.0F);
        boolean changed = this.displayedFloor != floor
                || this.moveDir != dir
                || Math.abs(this.targetDoorOpen - clampedDoor) > 0.015F;
        if (changed) {
            this.displayedFloor = floor;
            this.moveDir = dir;
            this.targetDoorOpen = clampedDoor;
            this.setChanged();
            if (this.level != null && !this.level.isClientSide) {
                BlockState st = this.getBlockState();
                this.level.sendBlockUpdated(this.worldPosition, st, st, 3);
            }
        }
    }

    @Override
    protected void saveAdditional(CompoundTag tag) {
        super.saveAdditional(tag);
        tag.putInt("DisplayedFloor", this.displayedFloor);
        tag.putInt("MoveDir", this.moveDir);
        tag.putFloat("DoorOpen", this.targetDoorOpen);
    }

    @Override
    public void load(CompoundTag tag) {
        super.load(tag);
        this.displayedFloor = Mth.clamp(tag.getInt("DisplayedFloor"), 0, 99);
        this.moveDir = Mth.clamp(tag.getInt("MoveDir"), -1, 1);
        this.targetDoorOpen = Mth.clamp(tag.getFloat("DoorOpen"), 0.0F, 1.0F);
        if (this.level == null) {
            this.clientDoorOpen = this.targetDoorOpen;
            this.prevClientDoorOpen = this.targetDoorOpen;
        }
    }

    @Override
    public CompoundTag getUpdateTag() {
        CompoundTag tag = new CompoundTag();
        this.saveAdditional(tag);
        return tag;
    }

    @Nullable
    @Override
    public Packet<ClientGamePacketListener> getUpdatePacket() {
        return ClientboundBlockEntityDataPacket.create(this);
    }

    @Override
    public AABB getRenderBoundingBox() {
        return new AABB(this.worldPosition).inflate(3.0D, 4.0D, 3.0D);
    }
}
