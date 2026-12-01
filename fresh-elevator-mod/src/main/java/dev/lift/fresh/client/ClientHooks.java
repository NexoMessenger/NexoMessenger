package dev.lift.fresh.client;

import dev.lift.fresh.FreshLift;
import dev.lift.fresh.entity.CabinEntity;
import dev.lift.fresh.network.LiftNetwork;
import com.mojang.blaze3d.platform.InputConstants;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.EntityRenderersEvent;
import net.minecraftforge.client.event.RegisterKeyMappingsEvent;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import org.lwjgl.glfw.GLFW;
import java.util.List;

public final class ClientHooks {
    private static final KeyMapping OPEN = new KeyMapping("key.fresh_lift.open", InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_G, "key.categories.fresh_lift");
    private ClientHooks() { }
    public static void openGuide() { Minecraft.getInstance().setScreen(new GuideScreen()); }
    public static void open(int entityId, List<Integer> floors, int direction, int pickupFloor) {
        Minecraft minecraft = Minecraft.getInstance();
        // The passenger sync can arrive a tick after the server's open-screen message.
        // The server still validates the passenger and destination when a button is pressed.
        if (minecraft.player != null && minecraft.level != null && minecraft.level.getEntity(entityId) instanceof CabinEntity)
            minecraft.setScreen(new FloorScreen(floors, direction, pickupFloor));
    }
    @Mod.EventBusSubscriber(modid = FreshLift.ID, value = Dist.CLIENT, bus = Mod.EventBusSubscriber.Bus.MOD)
    public static final class Registration {
        @SubscribeEvent public static void renderers(EntityRenderersEvent.RegisterRenderers event) {
            event.registerEntityRenderer(FreshLift.CABIN.get(), CabinRenderer::new);
            event.registerBlockEntityRenderer(FreshLift.CALL_PANEL_ENTITY.get(), CallPanelRenderer::new);
        }
        @SubscribeEvent public static void keys(RegisterKeyMappingsEvent event) { event.register(OPEN); }
    }
    @Mod.EventBusSubscriber(modid = FreshLift.ID, value = Dist.CLIENT, bus = Mod.EventBusSubscriber.Bus.FORGE)
    public static final class Ticks {
        @SubscribeEvent public static void tick(TickEvent.ClientTickEvent event) {
            if (event.phase != TickEvent.Phase.END) return;
            while (OPEN.consumeClick()) {
                Minecraft mc = Minecraft.getInstance();
                if (mc.screen == null && mc.player != null && mc.player.getVehicle() instanceof CabinEntity)
                    LiftNetwork.CHANNEL.sendToServer(new LiftNetwork.Request());
            }
        }
    }
}
