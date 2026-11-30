package dev.lift.fresh.entity;

import dev.lift.fresh.FreshLift;
import dev.lift.fresh.network.LiftNetwork;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.game.ClientGamePacketListener;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.util.Mth;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.Level;
import net.minecraftforge.network.NetworkHooks;
import java.util.List;

public final class CabinEntity extends Entity {
    private static final EntityDataAccessor<Boolean> DOORS_OPEN = SynchedEntityData.defineId(CabinEntity.class, EntityDataSerializers.BOOLEAN);
    private static final EntityDataAccessor<Integer> FLOOR_NUMBER = SynchedEntityData.defineId(CabinEntity.class, EntityDataSerializers.INT);
    private int shaftX, shaftZ;
    private int requestedDirection, pickupFloor;
    private double targetY, speed;
    private int departureDelay;
    private float doorAnimation, previousDoorAnimation;
    private boolean configured;

    public CabinEntity(EntityType<? extends CabinEntity> type, Level level) {
        super(type, level);
        setNoGravity(true);
    }
    public void initialise(int x0, int z0, int y) {
        shaftX = x0; shaftZ = z0; targetY = y; configured = true;
        setPos(x0 + 1.0, y, z0 + 1.0);
    }
    public int shaftX() { return shaftX; }
    public int shaftZ() { return shaftZ; }
    public boolean doorsOpen() { return entityData.get(DOORS_OPEN); }
    public int floorNumber() { return entityData.get(FLOOR_NUMBER); }
    public float doorProgress(float partial) { return Mth.lerp(partial, previousDoorAnimation, doorAnimation); }
    public List<Integer> floors() { return Shaft.floors(level(), shaftX, shaftZ); }
    public boolean canExit() {
        int y = Mth.floor(getY() + 0.5);
        return configured && speed == 0 && Math.abs(targetY - getY()) < 0.001 && Math.abs(getY() - y) < 0.001 && Shaft.floorAt(level(), shaftX, shaftZ, y);
    }
    public int requestedDirection() { return requestedDirection; }
    public int pickupFloor() { return pickupFloor; }
    public boolean canSelectFloor(int floorY) {
        return requestedDirection == 0 || (requestedDirection > 0 ? floorY > pickupFloor : floorY < pickupFloor);
    }
    public boolean selectFloor(int floorY) {
        if (!canSelectFloor(floorY) || !requestFloor(floorY)) return false;
        requestedDirection = 0;
        return true;
    }
    /** Calls never divert occupied or already moving cabins. Direction 0 is the legacy rail call. */
    public boolean requestCall(int floorY, int direction) {
        if (direction < -1 || direction > 1 || !getPassengers().isEmpty() || !floors().contains(floorY)) return false;
        if (direction != 0 && floors().stream().noneMatch(y -> (direction > 0 ? y > floorY : y < floorY)
                && Shaft.continuous(level(), shaftX, shaftZ, floorY, y))) return false;
        if (!requestFloor(floorY)) return false;
        requestedDirection = direction;
        pickupFloor = floorY;
        return true;
    }
    public boolean requestFloor(int floorY) {
        if (level().isClientSide || !configured || Math.abs(targetY - getY()) > 0.001) return false;
        if (!Shaft.floorAt(level(), shaftX, shaftZ, floorY) || !Shaft.continuous(level(), shaftX, shaftZ, getY(), floorY)) return false;
        targetY = floorY;
        departureDelay = Math.abs(targetY - getY()) > 0.001 ? 12 : 0;
        entityData.set(DOORS_OPEN, false);
        return true;
    }
    @Override protected void defineSynchedData() { entityData.define(DOORS_OPEN, false); entityData.define(FLOOR_NUMBER, 0); }
    @Override public void tick() {
        super.tick();
        if (level().isClientSide) {
            previousDoorAnimation = doorAnimation;
            doorAnimation = Mth.clamp(doorAnimation + (doorsOpen() ? 0.1f : -0.1f), 0, 1);
            return;
        }
        if (!configured) return;
        if (departureDelay > 0) { departureDelay--; return; }
        double remaining = targetY - getY();
        if (Math.abs(remaining) > 0.000001) {
            double step = Motion.nextStep(remaining, speed);
            int low = Mth.floor(getY() + Math.min(0, step));
            int high = Mth.floor(getY() + Math.max(0, step) + 2.79);
            boolean rails = true;
            for (int y = low; y <= high; y++) rails &= Shaft.railsAt(level(), shaftX, shaftZ, y);
            if (!rails || level().getBlockCollisions(this, getBoundingBox().move(0, step, 0)).iterator().hasNext()) {
                speed = 0;
                targetY = getY();
                for (Entity passenger : getPassengers()) if (passenger instanceof Player p)
                    p.displayClientMessage(net.minecraft.network.chat.Component.literal("Лифт остановлен: проверь направляющие и шахту."), true);
            } else {
                speed = Math.abs(step);
                setPos(shaftX + 1.0, getY() + step, shaftZ + 1.0);
                if (Math.abs(targetY - getY()) < 0.000001) { setPos(shaftX + 1.0, targetY, shaftZ + 1.0); speed = 0; }
            }
        } else speed = 0;
        boolean atFloor = canExit();
        entityData.set(DOORS_OPEN, atFloor);
        if (tickCount % 10 == 0) {
            List<Integer> allFloors = floors();
            int nearest = 0;
            double distance = Double.MAX_VALUE;
            for (int i = 0; i < allFloors.size(); i++) {
                double d = Math.abs(getY() - allFloors.get(i));
                if (d < distance) { distance = d; nearest = i + 1; }
            }
            entityData.set(FLOOR_NUMBER, nearest);
        }
    }
    @Override public InteractionResult interact(Player player, InteractionHand hand) {
        if (level().isClientSide) return InteractionResult.SUCCESS;
        if (player.isShiftKeyDown() && getPassengers().isEmpty() && canExit()) {
            if (!player.getAbilities().instabuild) spawnAtLocation(FreshLift.CABIN_ITEM.get());
            discard();
            return InteractionResult.CONSUME;
        }
        if (!canExit()) return InteractionResult.CONSUME;
        if (getPassengers().isEmpty() && player.startRiding(this)) {
            if (player instanceof ServerPlayer serverPlayer) LiftNetwork.open(serverPlayer, this);
        }
        return InteractionResult.CONSUME;
    }
    @Override protected boolean canAddPassenger(Entity entity) { return getPassengers().isEmpty() && entity instanceof Player; }
    @Override protected void positionRider(Entity passenger, Entity.MoveFunction move) {
        if (hasPassenger(passenger)) move.accept(passenger, getX(), getY() + 0.06, getZ());
    }
    @Override public boolean shouldRiderSit() { return false; }
    @Override public double getPassengersRidingOffset() { return 0.05; }
    @Override public boolean isPickable() { return true; }
    @Override public boolean hurt(DamageSource source, float amount) { return false; }
    @Override protected void readAdditionalSaveData(CompoundTag tag) {
        shaftX = tag.getInt("ShaftX"); shaftZ = tag.getInt("ShaftZ");
        configured = tag.getBoolean("Configured");
        requestedDirection = Mth.clamp(tag.getInt("CallDirection"), -1, 1);
        pickupFloor = tag.getInt("CallFloor");
        // A reload stops movement. A player can select an intact floor again after loading.
        targetY = getY(); speed = 0;
    }
    @Override protected void addAdditionalSaveData(CompoundTag tag) {
        tag.putInt("ShaftX", shaftX); tag.putInt("ShaftZ", shaftZ); tag.putBoolean("Configured", configured);
        tag.putInt("CallDirection", requestedDirection); tag.putInt("CallFloor", pickupFloor);
    }
    @Override public Packet<ClientGamePacketListener> getAddEntityPacket() { return NetworkHooks.getEntitySpawningPacket(this); }
}
