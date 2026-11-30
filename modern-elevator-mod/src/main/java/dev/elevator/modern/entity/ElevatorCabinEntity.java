package dev.elevator.modern.entity;

import dev.elevator.modern.ElevatorConstants;
import dev.elevator.modern.ModernElevatorMod;
import dev.elevator.modern.block.ElevatorGeometry;
import dev.elevator.modern.block.ElevatorPortalBlock;
import dev.elevator.modern.block.ElevatorShaftHelper;
import dev.elevator.modern.block.FloorStop;
import dev.elevator.modern.network.ClientboundOpenElevatorScreenPacket;
import dev.elevator.modern.network.ElevatorNetwork;
import net.minecraft.core.Direction;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.game.ClientGamePacketListener;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.Mth;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntitySelector;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.MoverType;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.PickaxeItem;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.entity.PartEntity;
import net.minecraftforge.network.NetworkHooks;
import net.minecraftforge.network.PacketDistributor;
import org.jetbrains.annotations.Nullable;

import java.util.List;

public class ElevatorCabinEntity extends Entity {
    private static final EntityDataAccessor<Integer> DATA_FACING =
            SynchedEntityData.defineId(ElevatorCabinEntity.class, EntityDataSerializers.INT);
    private static final EntityDataAccessor<Integer> DATA_STATE =
            SynchedEntityData.defineId(ElevatorCabinEntity.class, EntityDataSerializers.INT);
    private static final EntityDataAccessor<Float> DATA_START_Y =
            SynchedEntityData.defineId(ElevatorCabinEntity.class, EntityDataSerializers.FLOAT);
    private static final EntityDataAccessor<Float> DATA_TARGET_Y =
            SynchedEntityData.defineId(ElevatorCabinEntity.class, EntityDataSerializers.FLOAT);
    private static final EntityDataAccessor<Integer> DATA_DISPLAY_FLOOR =
            SynchedEntityData.defineId(ElevatorCabinEntity.class, EntityDataSerializers.INT);
    private static final EntityDataAccessor<Integer> DATA_MOVE_DIR =
            SynchedEntityData.defineId(ElevatorCabinEntity.class, EntityDataSerializers.INT);
    private static final EntityDataAccessor<Float> DATA_DOOR_OPEN =
            SynchedEntityData.defineId(ElevatorCabinEntity.class, EntityDataSerializers.FLOAT);

    private final ElevatorControlPart controlColumnPart;
    private final ElevatorControlPart secondaryWallPart;
    private final PartEntity<?>[] subParts;

    public float prevDoorOpen = 1.0F;
    private int autoCloseTicks = ElevatorConstants.AUTO_CLOSE_DELAY_TICKS;
    private boolean hasPendingDestination = false;
    private int humSoundTicker = 0;

    public ElevatorCabinEntity(EntityType<? extends ElevatorCabinEntity> type, Level level) {
        super(type, level);
        this.blocksBuilding = true;
        this.noPhysics = true;
        this.controlColumnPart = new ElevatorControlPart(this, 0.62F, 2.15F);
        this.secondaryWallPart = new ElevatorControlPart(this, 0.62F, 2.15F);
        this.subParts = new PartEntity<?>[]{this.controlColumnPart, this.secondaryWallPart};
    }

    @Override
    protected void defineSynchedData() {
        this.entityData.define(DATA_FACING, Direction.NORTH.get2DDataValue());
        this.entityData.define(DATA_STATE, ElevatorConstants.STATE_IDLE_OPEN);
        this.entityData.define(DATA_START_Y, 64.0F);
        this.entityData.define(DATA_TARGET_Y, 64.0F);
        this.entityData.define(DATA_DISPLAY_FLOOR, 1);
        this.entityData.define(DATA_MOVE_DIR, 0);
        this.entityData.define(DATA_DOOR_OPEN, 1.0F);
    }

    public Direction getCabinFacing() {
        return Direction.from2DDataValue(Mth.clamp(this.entityData.get(DATA_FACING), 0, 3));
    }

    public void setCabinFacing(Direction facing) {
        this.entityData.set(DATA_FACING, facing.get2DDataValue());
        this.setYRot(facing.toYRot());
    }

    public int getCabinState() {
        return this.entityData.get(DATA_STATE);
    }

    public int getDisplayedFloor() {
        return this.entityData.get(DATA_DISPLAY_FLOOR);
    }

    public int getMoveDir() {
        return this.entityData.get(DATA_MOVE_DIR);
    }

    public float getDoorOpen() {
        return this.entityData.get(DATA_DOOR_OPEN);
    }

    public float getLerpedDoorOpen(float partialTick) {
        return Mth.lerp(partialTick, this.prevDoorOpen, this.getDoorOpen());
    }

    public void initializeAtFloor(double centerX, double floorY, double centerZ, Direction facing) {
        this.setPos(centerX, floorY, centerZ);
        this.xo = centerX;
        this.yo = floorY;
        this.zo = centerZ;
        this.setCabinFacing(facing);
        this.entityData.set(DATA_START_Y, (float) floorY);
        this.entityData.set(DATA_TARGET_Y, (float) floorY);
        this.entityData.set(DATA_STATE, ElevatorConstants.STATE_IDLE_OPEN);
        this.entityData.set(DATA_DOOR_OPEN, 1.0F);
        this.prevDoorOpen = 1.0F;
        this.autoCloseTicks = ElevatorConstants.AUTO_CLOSE_DELAY_TICKS;
        this.updatePartPositions();
        if (!this.level().isClientSide) {
            List<FloorStop> floors = ElevatorShaftHelper.scanShaftFloors(this.level(), centerX, centerZ, facing);
            int floorNum = ElevatorShaftHelper.resolveNearestFloorNumber(floors, floorY);
            this.entityData.set(DATA_DISPLAY_FLOOR, floorNum);
            ElevatorShaftHelper.syncShaftPortalsAndSensors(
                    this.level(), centerX, centerZ, facing, floors, floorY, floorNum, 0, 1.0F);
        }
    }

    @Override
    public boolean isPickable() {
        return true;
    }

    @Override
    public boolean canBeCollidedWith() {
        return true;
    }

    @Override
    public boolean isPushable() {
        return false;
    }

    @Override
    protected Entity.MovementEmission getMovementEmission() {
        return Entity.MovementEmission.NONE;
    }

    @Override
    public boolean isMultipartEntity() {
        return true;
    }

    @Override
    public PartEntity<?>[] getParts() {
        return this.subParts;
    }

    private void updatePartPositions() {
        Direction facing = this.getCabinFacing();
        Direction insideRight = facing.getClockWise();
        double baseX = this.getX();
        double baseY = this.getY();
        double baseZ = this.getZ();

        // Главная чёрная стойка с кнопками справа у дверей (как на референсном фото кабины)
        double colX = baseX + facing.getStepX() * 0.72D + insideRight.getStepX() * 0.68D;
        double colZ = baseZ + facing.getStepZ() * 0.72D + insideRight.getStepZ() * 0.68D;
        this.controlColumnPart.moveTo(colX, baseY + 0.35D, colZ);

        // Дополнительная зона взаимодействия у поручня на противоположной стене
        double railX = baseX - insideRight.getStepX() * 0.72D;
        double railZ = baseZ - insideRight.getStepZ() * 0.72D;
        this.secondaryWallPart.moveTo(railX, baseY + 0.35D, railZ);
    }

    @Override
    public void lerpTo(double x, double y, double z, float yRot, float xRot, int steps, boolean teleport) {
        // Не даём стандартной интерполяции дёргать кабину при плавном синхронном подъёме,
        // корректируем только если накопилось заметное расхождение.
        if (teleport || this.position().distanceToSqr(x, y, z) > 0.16D) {
            this.setPos(x, y, z);
            this.updatePartPositions();
        }
    }

    @Override
    public void tick() {
        super.tick();
        this.xo = this.getX();
        this.yo = this.getY();
        this.zo = this.getZ();
        this.prevDoorOpen = this.getDoorOpen();

        if (this.level().isClientSide) {
            this.clientSmoothMoveTick();
        } else {
            this.serverLogicTick();
        }

        this.updatePartPositions();
    }

    private void clientSmoothMoveTick() {
        if (this.getCabinState() == ElevatorConstants.STATE_MOVING) {
            double targetY = this.entityData.get(DATA_TARGET_Y);
            double startY = this.entityData.get(DATA_START_Y);
            double currentY = this.getY();
            double remaining = Math.abs(targetY - currentY);
            if (remaining > 0.001D) {
                double traveled = Math.abs(currentY - startY);
                double step = ElevatorConstants.computeSmoothStep(remaining, traveled);
                double dy = Math.copySign(step, targetY - currentY);
                this.moveCabinAndPassengers(dy);
            }
        }
    }

    private void serverLogicTick() {
        Direction facing = this.getCabinFacing();
        int state = this.getCabinState();
        float door = this.getDoorOpen();
        double currentY = this.getY();
        double targetY = this.entityData.get(DATA_TARGET_Y);

        switch (state) {
            case ElevatorConstants.STATE_IDLE_OPEN -> {
                if (door < 1.0F) {
                    door = Math.min(1.0F, door + ElevatorConstants.DOOR_SPEED_PER_TICK);
                    this.entityData.set(DATA_DOOR_OPEN, door);
                }
                if (this.autoCloseTicks > 0) {
                    this.autoCloseTicks--;
                    if (this.autoCloseTicks == 0) {
                        this.hasPendingDestination = false;
                        this.entityData.set(DATA_STATE, ElevatorConstants.STATE_CLOSING);
                        this.playCabinSound(SoundEvents.IRON_DOOR_CLOSE, 0.45F, 1.25F);
                    }
                }
            }
            case ElevatorConstants.STATE_CLOSING -> {
                door = Math.max(0.0F, door - ElevatorConstants.DOOR_SPEED_PER_TICK);
                this.entityData.set(DATA_DOOR_OPEN, door);
                if (door <= 0.001F) {
                    this.entityData.set(DATA_DOOR_OPEN, 0.0F);
                    if (this.hasPendingDestination && Math.abs(targetY - currentY) > 0.02D) {
                        this.entityData.set(DATA_START_Y, (float) currentY);
                        this.entityData.set(DATA_MOVE_DIR, targetY > currentY ? 1 : -1);
                        this.entityData.set(DATA_STATE, ElevatorConstants.STATE_MOVING);
                        this.humSoundTicker = 0;
                    } else {
                        this.hasPendingDestination = false;
                        this.entityData.set(DATA_MOVE_DIR, 0);
                        this.entityData.set(DATA_STATE, ElevatorConstants.STATE_IDLE_CLOSED);
                    }
                }
            }
            case ElevatorConstants.STATE_MOVING -> {
                double remaining = Math.abs(targetY - currentY);
                if (remaining <= 0.004D) {
                    double finalDy = targetY - currentY;
                    if (Math.abs(finalDy) > 1.0E-5D) {
                        this.moveCabinAndPassengers(finalDy);
                    }
                    this.hasPendingDestination = false;
                    this.entityData.set(DATA_MOVE_DIR, 0);
                    this.entityData.set(DATA_STATE, ElevatorConstants.STATE_OPENING);
                    // Мягкий приятный сигнал прибытия на этаж
                    this.playCabinSound(SoundEvents.NOTE_BLOCK_CHIME.value(), 0.75F, 1.35F);
                    this.playCabinSound(SoundEvents.IRON_DOOR_OPEN, 0.45F, 1.25F);
                } else {
                    double startY = this.entityData.get(DATA_START_Y);
                    double traveled = Math.abs(currentY - startY);
                    double step = ElevatorConstants.computeSmoothStep(remaining, traveled);
                    double dy = Math.copySign(step, targetY - currentY);
                    this.moveCabinAndPassengers(dy);

                    this.humSoundTicker++;
                    if (this.humSoundTicker % 16 == 1) {
                        this.playCabinSound(SoundEvents.MINECART_RIDING, 0.18F, 1.55F);
                    }
                }
            }
            case ElevatorConstants.STATE_OPENING -> {
                door = Math.min(1.0F, door + ElevatorConstants.DOOR_SPEED_PER_TICK);
                this.entityData.set(DATA_DOOR_OPEN, door);
                if (door >= 0.999F) {
                    this.entityData.set(DATA_DOOR_OPEN, 1.0F);
                    this.autoCloseTicks = ElevatorConstants.AUTO_CLOSE_DELAY_TICKS;
                    this.entityData.set(DATA_STATE, ElevatorConstants.STATE_IDLE_OPEN);
                }
            }
            default -> {
                // STATE_IDLE_CLOSED — спокойно ждёт вызова с закрытыми дверями
            }
        }

        // Раз в 2 тика или в движении синхронизируем табло этажа и порталы шахты
        if (this.tickCount % 2 == 0 || this.getCabinState() != ElevatorConstants.STATE_IDLE_CLOSED) {
            List<FloorStop> floors = ElevatorShaftHelper.scanShaftFloors(
                    this.level(), this.getX(), this.getZ(), facing);
            int nearestFloor = ElevatorShaftHelper.resolveNearestFloorNumber(floors, this.getY());
            this.entityData.set(DATA_DISPLAY_FLOOR, nearestFloor);
            ElevatorShaftHelper.syncShaftPortalsAndSensors(
                    this.level(),
                    this.getX(),
                    this.getZ(),
                    facing,
                    floors,
                    this.getY(),
                    nearestFloor,
                    this.getMoveDir(),
                    this.getDoorOpen()
            );
        }
    }

    private void moveCabinAndPassengers(double dy) {
        if (Math.abs(dy) < 1.0E-6D) {
            return;
        }
        double oldY = this.getY();
        double newY = oldY + dy;
        double oldTopY = oldY + ElevatorConstants.CABIN_FLOOR_HEIGHT;
        double newTopY = newY + ElevatorConstants.CABIN_FLOOR_HEIGHT;

        AABB passengerZone = new AABB(
                this.getX() - 0.95D, oldY - 0.15D, this.getZ() - 0.95D,
                this.getX() + 0.95D, oldY + 2.65D, this.getZ() + 0.95D
        );
        List<Entity> passengers = this.level().getEntities(
                this,
                passengerZone,
                EntitySelector.NO_SPECTATORS.and(e -> !(e instanceof ElevatorCabinEntity) && !(e instanceof PartEntity<?>))
        );

        if (dy > 0.0D) {
            // При подъёме сначала плавно приподнимаем пассажиров, затем поднимаем пол кабины под ними
            for (Entity p : passengers) {
                p.move(MoverType.SHULKER_BOX, new Vec3(0.0D, dy, 0.0D));
                if (p.getY() < newTopY) {
                    p.setPos(p.getX(), newTopY, p.getZ());
                }
                p.setOnGround(true);
                p.fallDistance = 0.0F;
            }
            this.setPos(this.getX(), newY, this.getZ());
        } else {
            // При спуске сначала опускаем пол кабины, затем мягко опускаем стоящих пассажиров без подпрыгиваний
            this.setPos(this.getX(), newY, this.getZ());
            for (Entity p : passengers) {
                if (p.getY() <= oldTopY + 0.45D && p.getDeltaMovement().y <= 0.08D) {
                    p.move(MoverType.SHULKER_BOX, new Vec3(0.0D, dy, 0.0D));
                    p.setOnGround(true);
                }
                p.fallDistance = 0.0F;
            }
        }
    }

    private void playCabinSound(net.minecraft.sounds.SoundEvent sound, float volume, float pitch) {
        this.level().playSound(null, this.getX(), this.getY() + 1.2D, this.getZ(), sound, SoundSource.BLOCKS, volume, pitch);
    }

    /**
     * Вызов кабины снаружи нажатием кнопки портала на этаже floorY.
     */
    public void callFromHallFloor(int floorY, @Nullable Player caller) {
        if (this.level().isClientSide) {
            return;
        }
        int state = this.getCabinState();
        if (Math.abs(this.getY() - floorY) <= 0.04D && state != ElevatorConstants.STATE_MOVING) {
            this.requestOpenDoors();
            return;
        }
        this.sendToFloorY(floorY, caller);
    }

    /**
     * Отправка кабины на выбранный этаж (из меню внутри кабины или по вызову с этажа).
     */
    public void sendToFloorY(int targetFloorY, @Nullable Player requester) {
        if (this.level().isClientSide) {
            return;
        }
        if (this.getCabinState() == ElevatorConstants.STATE_MOVING) {
            if (requester != null) {
                requester.displayClientMessage(
                        Component.translatable("message.modern_elevator.already_moving"), true);
            }
            return;
        }

        if (Math.abs(this.getY() - targetFloorY) <= 0.04D) {
            this.requestOpenDoors();
            return;
        }

        int currentBlockY = Mth.floor(this.getY() + 0.1D);
        if (!ElevatorShaftHelper.hasGuideRailsInShaft(this.level(), this.getX(), this.getZ(), currentBlockY, targetFloorY)) {
            if (requester != null) {
                requester.displayClientMessage(
                        Component.translatable("message.modern_elevator.no_rails"), true);
            }
            return;
        }

        this.entityData.set(DATA_TARGET_Y, (float) targetFloorY);
        this.hasPendingDestination = true;

        if (this.getDoorOpen() <= 0.01F) {
            this.entityData.set(DATA_START_Y, (float) this.getY());
            this.entityData.set(DATA_MOVE_DIR, targetFloorY > this.getY() ? 1 : -1);
            this.entityData.set(DATA_STATE, ElevatorConstants.STATE_MOVING);
            this.humSoundTicker = 0;
        } else if (this.getCabinState() != ElevatorConstants.STATE_CLOSING) {
            this.entityData.set(DATA_STATE, ElevatorConstants.STATE_CLOSING);
            this.playCabinSound(SoundEvents.IRON_DOOR_CLOSE, 0.45F, 1.25F);
        }
    }

    public void requestOpenDoors() {
        if (this.level().isClientSide || this.getCabinState() == ElevatorConstants.STATE_MOVING) {
            return;
        }
        this.hasPendingDestination = false;
        this.autoCloseTicks = ElevatorConstants.AUTO_CLOSE_DELAY_TICKS;
        if (this.getCabinState() != ElevatorConstants.STATE_IDLE_OPEN
                && this.getCabinState() != ElevatorConstants.STATE_OPENING) {
            this.entityData.set(DATA_STATE, ElevatorConstants.STATE_OPENING);
            this.playCabinSound(SoundEvents.IRON_DOOR_OPEN, 0.45F, 1.25F);
        }
    }

    public void requestCloseDoors() {
        if (this.level().isClientSide || this.getCabinState() == ElevatorConstants.STATE_MOVING) {
            return;
        }
        if (this.getDoorOpen() > 0.01F && this.getCabinState() != ElevatorConstants.STATE_CLOSING) {
            this.hasPendingDestination = false;
            this.entityData.set(DATA_STATE, ElevatorConstants.STATE_CLOSING);
            this.playCabinSound(SoundEvents.IRON_DOOR_CLOSE, 0.45F, 1.25F);
        }
    }

    @Override
    public InteractionResult interact(Player player, InteractionHand hand) {
        if (hand != InteractionHand.MAIN_HAND) {
            return InteractionResult.PASS;
        }
        if (!this.level().isClientSide && player instanceof ServerPlayer serverPlayer) {
            List<FloorStop> stops = ElevatorShaftHelper.scanShaftFloors(
                    this.level(), this.getX(), this.getZ(), this.getCabinFacing());
            int currentFloor = ElevatorShaftHelper.resolveNearestFloorNumber(stops, this.getY());
            int activeTargetY = this.hasPendingDestination || this.getCabinState() == ElevatorConstants.STATE_MOVING
                    ? Math.round(this.entityData.get(DATA_TARGET_Y))
                    : Integer.MIN_VALUE;

            ElevatorNetwork.CHANNEL.send(
                    PacketDistributor.PLAYER.with(() -> serverPlayer),
                    new ClientboundOpenElevatorScreenPacket(
                            this.getId(),
                            currentFloor,
                            this.getMoveDir(),
                            activeTargetY,
                            stops
                    )
            );
        }
        return InteractionResult.sidedSuccess(this.level().isClientSide);
    }

    @Override
    public boolean hurt(DamageSource source, float amount) {
        if (this.level().isClientSide || this.isRemoved()) {
            return true;
        }
        if (source.getEntity() instanceof Player player && player.isShiftKeyDown()) {
            boolean canDismantle = player.isCreative()
                    || player.getMainHandItem().getItem() instanceof PickaxeItem;
            if (canDismantle) {
                Direction facing = this.getCabinFacing();
                List<FloorStop> floors = ElevatorShaftHelper.scanShaftFloors(
                        this.level(), this.getX(), this.getZ(), facing);
                for (FloorStop stop : floors) {
                    if (stop.portalMasterPos() != null) {
                        ElevatorPortalBlock.setPortalPassable(this.level(), stop.portalMasterPos(), facing, false);
                    }
                }
                if (!player.isCreative()) {
                    this.spawnAtLocation(new ItemStack(ModernElevatorMod.ELEVATOR_CABIN_ITEM.get()));
                }
                this.playCabinSound(SoundEvents.NETHERITE_BLOCK_BREAK, 0.85F, 1.0F);
                this.discard();
                return true;
            }
        }
        return false;
    }

    @Override
    protected void readAdditionalSaveData(CompoundTag tag) {
        this.setCabinFacing(Direction.from2DDataValue(tag.getInt("CabinFacing")));
        this.entityData.set(DATA_STATE, tag.getInt("CabinState"));
        this.entityData.set(DATA_START_Y, tag.getFloat("StartY"));
        this.entityData.set(DATA_TARGET_Y, tag.getFloat("TargetY"));
        this.entityData.set(DATA_DISPLAY_FLOOR, tag.getInt("DisplayFloor"));
        this.entityData.set(DATA_MOVE_DIR, tag.getInt("MoveDir"));
        float door = Mth.clamp(tag.getFloat("DoorOpen"), 0.0F, 1.0F);
        this.entityData.set(DATA_DOOR_OPEN, door);
        this.prevDoorOpen = door;
        this.hasPendingDestination = tag.getBoolean("HasPendingDestination");
        this.autoCloseTicks = tag.getInt("AutoCloseTicks");
    }

    @Override
    protected void addAdditionalSaveData(CompoundTag tag) {
        tag.putInt("CabinFacing", this.getCabinFacing().get2DDataValue());
        tag.putInt("CabinState", this.getCabinState());
        tag.putFloat("StartY", this.entityData.get(DATA_START_Y));
        tag.putFloat("TargetY", this.entityData.get(DATA_TARGET_Y));
        tag.putInt("DisplayFloor", this.getDisplayedFloor());
        tag.putInt("MoveDir", this.getMoveDir());
        tag.putFloat("DoorOpen", this.getDoorOpen());
        tag.putBoolean("HasPendingDestination", this.hasPendingDestination);
        tag.putInt("AutoCloseTicks", this.autoCloseTicks);
    }

    @Override
    public AABB getBoundingBoxForCulling() {
        return this.getBoundingBox().expandTowards(0.0D, 3.2D, 0.0D).inflate(0.5D);
    }

    @Override
    public Packet<ClientGamePacketListener> getAddEntityPacket() {
        return NetworkHooks.getEntitySpawningPacket(this);
    }
}
