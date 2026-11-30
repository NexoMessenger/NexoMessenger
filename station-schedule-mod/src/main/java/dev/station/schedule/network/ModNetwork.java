package dev.station.schedule.network;

import dev.station.schedule.ScheduleConstants;
import net.minecraft.resources.ResourceLocation;
import net.minecraftforge.network.NetworkDirection;
import net.minecraftforge.network.NetworkRegistry;
import net.minecraftforge.network.simple.SimpleChannel;

import java.util.Optional;

public final class ModNetwork {
    private static final String PROTOCOL_VERSION = "1";

    public static final SimpleChannel CHANNEL = NetworkRegistry.newSimpleChannel(
            new ResourceLocation(ScheduleConstants.MODID, "main"),
            () -> PROTOCOL_VERSION,
            PROTOCOL_VERSION::equals,
            PROTOCOL_VERSION::equals
    );

    private static boolean registered = false;

    private ModNetwork() {
    }

    public static synchronized void register() {
        if (registered) {
            return;
        }
        int id = 0;
        CHANNEL.registerMessage(
                id++,
                ClientboundOpenBoardScreenPacket.class,
                ClientboundOpenBoardScreenPacket::encode,
                ClientboundOpenBoardScreenPacket::decode,
                ClientboundOpenBoardScreenPacket::handle,
                Optional.of(NetworkDirection.PLAY_TO_CLIENT)
        );
        CHANNEL.registerMessage(
                id++,
                ServerboundSaveBoardSchedulePacket.class,
                ServerboundSaveBoardSchedulePacket::encode,
                ServerboundSaveBoardSchedulePacket::decode,
                ServerboundSaveBoardSchedulePacket::handle,
                Optional.of(NetworkDirection.PLAY_TO_SERVER)
        );
        registered = true;
    }
}
