package dev.elevator.modern.network;

import dev.elevator.modern.ElevatorConstants;
import dev.elevator.modern.block.ElevatorShaftHelper;
import dev.elevator.modern.block.FloorStop;
import dev.elevator.modern.entity.ElevatorCabinEntity;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.Entity;
import net.minecraftforge.network.NetworkEvent;

import java.util.List;
import java.util.function.Supplier;

public class ServerboundElevatorActionPacket {
    private final int cabinEntityId;
    private final int actionType;
    private final int targetFloorY;

    public ServerboundElevatorActionPacket(int cabinEntityId, int actionType, int targetFloorY) {
        this.cabinEntityId = cabinEntityId;
        this.actionType = actionType;
        this.targetFloorY = targetFloorY;
    }

    public static void encode(ServerboundElevatorActionPacket msg, FriendlyByteBuf buf) {
        buf.writeVarInt(msg.cabinEntityId);
        buf.writeByte(msg.actionType);
        buf.writeInt(msg.targetFloorY);
    }

    public static ServerboundElevatorActionPacket decode(FriendlyByteBuf buf) {
        int cabinId = buf.readVarInt();
        int action = buf.readByte();
        int floorY = buf.readInt();
        return new ServerboundElevatorActionPacket(cabinId, action, floorY);
    }

    public static void handle(ServerboundElevatorActionPacket msg, Supplier<NetworkEvent.Context> ctxSupplier) {
        NetworkEvent.Context ctx = ctxSupplier.get();
        ctx.enqueueWork(() -> {
            ServerPlayer sender = ctx.getSender();
            if (sender == null || sender.isSpectator()) {
                return;
            }
            Entity entity = sender.level().getEntity(msg.cabinEntityId);
            if (!(entity instanceof ElevatorCabinEntity cabin) || !cabin.isAlive()) {
                return;
            }
            if (sender.distanceToSqr(cabin.getX(), cabin.getY() + 1.2D, cabin.getZ()) > 64.0D) {
                return;
            }

            switch (msg.actionType) {
                case ElevatorConstants.ACTION_GO_TO_FLOOR -> {
                    // Серверная проверка: отправляем кабину только на реально существующий этаж этой шахты
                    List<FloorStop> validStops = ElevatorShaftHelper.scanShaftFloors(
                            sender.level(), cabin.getX(), cabin.getZ(), cabin.getCabinFacing());
                    boolean exists = validStops.stream().anyMatch(s -> s.floorY() == msg.targetFloorY);
                    if (exists) {
                        cabin.sendToFloorY(msg.targetFloorY, sender);
                    }
                }
                case ElevatorConstants.ACTION_OPEN_DOORS -> cabin.requestOpenDoors();
                case ElevatorConstants.ACTION_CLOSE_DOORS -> cabin.requestCloseDoors();
                default -> {
                }
            }
        });
        ctx.setPacketHandled(true);
    }
}
