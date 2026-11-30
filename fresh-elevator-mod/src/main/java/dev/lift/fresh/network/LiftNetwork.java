package dev.lift.fresh.network;

import dev.lift.fresh.FreshLift;
import dev.lift.fresh.client.ClientHooks;
import dev.lift.fresh.entity.CabinEntity;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerPlayer;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.fml.DistExecutor;
import net.minecraftforge.network.NetworkDirection;
import net.minecraftforge.network.NetworkEvent;
import net.minecraftforge.network.NetworkRegistry;
import net.minecraftforge.network.PacketDistributor;
import net.minecraftforge.network.simple.SimpleChannel;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.function.Supplier;

public final class LiftNetwork {
    private static final String VERSION = "2";
    public static final SimpleChannel CHANNEL = NetworkRegistry.newSimpleChannel(new ResourceLocation(FreshLift.ID, "main"), () -> VERSION, VERSION::equals, VERSION::equals);
    private static boolean registered;
    private LiftNetwork() { }
    public static synchronized void register() {
        if (registered) return;
        CHANNEL.registerMessage(0, Open.class, Open::encode, Open::decode, Open::handle, Optional.of(NetworkDirection.PLAY_TO_CLIENT));
        CHANNEL.registerMessage(1, Request.class, Request::encode, Request::decode, Request::handle, Optional.of(NetworkDirection.PLAY_TO_SERVER));
        CHANNEL.registerMessage(2, Select.class, Select::encode, Select::decode, Select::handle, Optional.of(NetworkDirection.PLAY_TO_SERVER));
        registered = true;
    }
    public static void open(ServerPlayer player, CabinEntity cabin) {
        if (player.getVehicle() == cabin) CHANNEL.send(PacketDistributor.PLAYER.with(() -> player), new Open(cabin.getId(), cabin.floors(), cabin.requestedDirection(), cabin.pickupFloor()));
    }
    public record Open(int id, List<Integer> floors, int direction, int pickupFloor) {
        static void encode(Open packet, FriendlyByteBuf buf) {
            buf.writeVarInt(packet.id); buf.writeVarInt(packet.floors.size()); packet.floors.forEach(buf::writeInt);
            buf.writeInt(packet.direction); buf.writeInt(packet.pickupFloor);
        }
        static Open decode(FriendlyByteBuf buf) {
            int id = buf.readVarInt(), size = buf.readVarInt();
            if (size < 0 || size > 64) throw new IllegalArgumentException("Invalid floor count");
            List<Integer> floors = new ArrayList<>();
            for (int i = 0; i < size; i++) floors.add(buf.readInt());
            int direction = buf.readInt(), pickup = buf.readInt();
            if (direction < -1 || direction > 1) throw new IllegalArgumentException("Invalid direction");
            return new Open(id, floors, direction, pickup);
        }
        static void handle(Open packet, Supplier<NetworkEvent.Context> source) {
            NetworkEvent.Context ctx = source.get();
            ctx.enqueueWork(() -> DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> () -> ClientHooks.open(packet.id, packet.floors, packet.direction, packet.pickupFloor)));
            ctx.setPacketHandled(true);
        }
    }
    public record Request() {
        static void encode(Request packet, FriendlyByteBuf buf) { }
        static Request decode(FriendlyByteBuf buf) { return new Request(); }
        static void handle(Request packet, Supplier<NetworkEvent.Context> source) {
            NetworkEvent.Context ctx = source.get();
            ctx.enqueueWork(() -> {
                ServerPlayer player = ctx.getSender();
                if (player != null && !player.isSpectator() && player.getVehicle() instanceof CabinEntity cabin) open(player, cabin);
            });
            ctx.setPacketHandled(true);
        }
    }
    public record Select(int floorY) {
        static void encode(Select packet, FriendlyByteBuf buf) { buf.writeInt(packet.floorY); }
        static Select decode(FriendlyByteBuf buf) { return new Select(buf.readInt()); }
        static void handle(Select packet, Supplier<NetworkEvent.Context> source) {
            NetworkEvent.Context ctx = source.get();
            ctx.enqueueWork(() -> {
                ServerPlayer player = ctx.getSender();
                if (player == null || player.isSpectator() || !(player.getVehicle() instanceof CabinEntity cabin)) return;
                if (!cabin.floors().contains(packet.floorY) || !cabin.selectFloor(packet.floorY))
                    player.displayClientMessage(Component.literal("Этаж недоступен: проверь направляющие."), true);
            });
            ctx.setPacketHandled(true);
        }
    }
}
