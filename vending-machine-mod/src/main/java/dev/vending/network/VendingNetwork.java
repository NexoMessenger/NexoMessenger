package dev.vending.network;

import dev.vending.VendingMod;
import dev.vending.menu.Shop;
import dev.vending.menu.VendingMenu;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraftforge.network.NetworkDirection;
import net.minecraftforge.network.NetworkEvent;
import net.minecraftforge.network.NetworkRegistry;
import net.minecraftforge.network.simple.SimpleChannel;
import java.util.Optional;
import java.util.function.Supplier;

public final class VendingNetwork {
    private static final String VERSION = "1";
    public static final SimpleChannel CHANNEL = NetworkRegistry.newSimpleChannel(new ResourceLocation(VendingMod.ID, "main"), () -> VERSION, VERSION::equals, VERSION::equals);
    private VendingNetwork() { }
    public static void register() {
        CHANNEL.registerMessage(0, Purchase.class, Purchase::encode, Purchase::decode, Purchase::handle, Optional.of(NetworkDirection.PLAY_TO_SERVER));
    }
    public record Purchase(int containerId, int product) {
        public static void encode(Purchase p, FriendlyByteBuf buf) { buf.writeVarInt(p.containerId); buf.writeVarInt(p.product); }
        public static Purchase decode(FriendlyByteBuf buf) { return new Purchase(buf.readVarInt(), buf.readVarInt()); }
        public static void handle(Purchase p, Supplier<NetworkEvent.Context> supplier) {
            NetworkEvent.Context context = supplier.get();
            context.enqueueWork(() -> {
                ServerPlayer player = context.getSender();
                if (player == null || !player.isAlive() || player.isSpectator() || !(player.containerMenu instanceof VendingMenu menu)
                        || menu.containerId != p.containerId || !menu.stillValid(player)) return;
                Shop product = Shop.fromIndex(p.product);
                if (product == null) return;
                Shop.Result result = product.buy(player);
                if (result == Shop.Result.SUCCESS) {
                    player.displayClientMessage(Component.translatable("message.vending_fresh.success", product.item().getDescription()), true);
                    player.level().playSound(null, menu.machine(), SoundEvents.ITEM_PICKUP, SoundSource.BLOCKS, 0.65f, 1.0f);
                    menu.broadcastChanges();
                } else player.displayClientMessage(Component.translatable(result == Shop.Result.NO_MONEY ? "message.vending_fresh.no_money" : "message.vending_fresh.no_space"), true);
            });
            context.setPacketHandled(true);
        }
    }
}
