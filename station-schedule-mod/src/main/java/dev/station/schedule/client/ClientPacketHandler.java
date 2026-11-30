package dev.station.schedule.client;

import dev.station.schedule.data.BoardScheduleData;
import net.minecraft.client.Minecraft;
import net.minecraft.core.BlockPos;

public final class ClientPacketHandler {
    private ClientPacketHandler() {
    }

    public static void openBoardScreen(BlockPos masterPos, BoardScheduleData scheduleData) {
        Minecraft mc = Minecraft.getInstance();
        mc.setScreen(new StationBoardScreen(masterPos, scheduleData));
    }
}
