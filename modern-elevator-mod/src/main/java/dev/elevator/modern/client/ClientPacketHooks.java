package dev.elevator.modern.client;

import dev.elevator.modern.network.ClientboundOpenElevatorScreenPacket;
import net.minecraft.client.Minecraft;

import java.util.List;

public final class ClientPacketHooks {
    private ClientPacketHooks() {
    }

    public static void openElevatorScreen(
            int cabinEntityId,
            int currentFloor,
            int moveDir,
            int activeTargetY,
            List<ClientboundOpenElevatorScreenPacket.FloorEntry> floors
    ) {
        Minecraft mc = Minecraft.getInstance();
        mc.setScreen(new ElevatorFloorScreen(cabinEntityId, currentFloor, moveDir, activeTargetY, floors));
    }
}
