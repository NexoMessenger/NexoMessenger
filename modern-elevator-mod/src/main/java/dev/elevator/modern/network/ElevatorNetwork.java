package dev.elevator.modern.network;

import dev.elevator.modern.ElevatorConstants;
import net.minecraft.resources.ResourceLocation;
import net.minecraftforge.network.NetworkDirection;
import net.minecraftforge.network.NetworkRegistry;
import net.minecraftforge.network.simple.SimpleChannel;

import java.util.Optional;

public final class ElevatorNetwork {
    private static final String PROTOCOL_VERSION = "1";

    public static final SimpleChannel CHANNEL = NetworkRegistry.newSimpleChannel(
            new ResourceLocation(ElevatorConstants.MODID, "main"),
            () -> PROTOCOL_VERSION,
            PROTOCOL_VERSION::equals,
            PROTOCOL_VERSION::equals
    );

    private static int nextId = 0;

    private ElevatorNetwork() {
    }

    public static void register() {
        CHANNEL.registerMessage(
                nextId++,
                ClientboundOpenElevatorScreenPacket.class,
                ClientboundOpenElevatorScreenPacket::encode,
                ClientboundOpenElevatorScreenPacket::decode,
                ClientboundOpenElevatorScreenPacket::handle,
                Optional.of(NetworkDirection.PLAY_TO_CLIENT)
        );
        CHANNEL.registerMessage(
                nextId++,
                ServerboundElevatorActionPacket.class,
                ServerboundElevatorActionPacket::encode,
                ServerboundElevatorActionPacket::decode,
                ServerboundElevatorActionPacket::handle,
                Optional.of(NetworkDirection.PLAY_TO_SERVER)
        );
    }
}
