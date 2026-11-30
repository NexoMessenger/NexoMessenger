package dev.elevator.modern.network;

import dev.elevator.modern.block.FloorStop;
import dev.elevator.modern.client.ClientPacketHooks;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.fml.DistExecutor;
import net.minecraftforge.network.NetworkEvent;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;

public class ClientboundOpenElevatorScreenPacket {
    public record FloorEntry(int floorNumber, int floorY) {
    }

    private final int cabinEntityId;
    private final int currentFloor;
    private final int moveDir;
    private final int activeTargetY;
    private final List<FloorEntry> floors;

    public ClientboundOpenElevatorScreenPacket(
            int cabinEntityId,
            int currentFloor,
            int moveDir,
            int activeTargetY,
            List<FloorStop> stops
    ) {
        this.cabinEntityId = cabinEntityId;
        this.currentFloor = currentFloor;
        this.moveDir = moveDir;
        this.activeTargetY = activeTargetY;
        this.floors = new ArrayList<>(stops.size());
        for (FloorStop stop : stops) {
            this.floors.add(new FloorEntry(stop.floorNumber(), stop.floorY()));
        }
    }

    private ClientboundOpenElevatorScreenPacket(
            int cabinEntityId,
            int currentFloor,
            int moveDir,
            int activeTargetY,
            List<FloorEntry> floors,
            boolean raw
    ) {
        this.cabinEntityId = cabinEntityId;
        this.currentFloor = currentFloor;
        this.moveDir = moveDir;
        this.activeTargetY = activeTargetY;
        this.floors = floors;
    }

    public static void encode(ClientboundOpenElevatorScreenPacket msg, FriendlyByteBuf buf) {
        buf.writeVarInt(msg.cabinEntityId);
        buf.writeVarInt(msg.currentFloor);
        buf.writeByte(msg.moveDir);
        buf.writeInt(msg.activeTargetY);
        int count = Math.min(msg.floors.size(), 64);
        buf.writeVarInt(count);
        for (int i = 0; i < count; i++) {
            FloorEntry entry = msg.floors.get(i);
            buf.writeVarInt(entry.floorNumber());
            buf.writeInt(entry.floorY());
        }
    }

    public static ClientboundOpenElevatorScreenPacket decode(FriendlyByteBuf buf) {
        int cabinId = buf.readVarInt();
        int currentFloor = buf.readVarInt();
        int moveDir = buf.readByte();
        int activeTargetY = buf.readInt();
        int count = Math.min(buf.readVarInt(), 64);
        List<FloorEntry> floors = new ArrayList<>(count);
        for (int i = 0; i < count; i++) {
            int fNum = buf.readVarInt();
            int fY = buf.readInt();
            floors.add(new FloorEntry(fNum, fY));
        }
        return new ClientboundOpenElevatorScreenPacket(cabinId, currentFloor, moveDir, activeTargetY, floors, true);
    }

    public static void handle(ClientboundOpenElevatorScreenPacket msg, Supplier<NetworkEvent.Context> ctxSupplier) {
        NetworkEvent.Context ctx = ctxSupplier.get();
        ctx.enqueueWork(() -> DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> () ->
                ClientPacketHooks.openElevatorScreen(
                        msg.cabinEntityId,
                        msg.currentFloor,
                        msg.moveDir,
                        msg.activeTargetY,
                        msg.floors
                )));
        ctx.setPacketHandled(true);
    }
}
