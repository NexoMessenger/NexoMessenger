package dev.lift.fresh.entity;

import dev.lift.fresh.FreshLift;
import net.minecraft.world.entity.player.Player;
import net.minecraftforge.event.entity.EntityMountEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

@Mod.EventBusSubscriber(modid = FreshLift.ID, bus = Mod.EventBusSubscriber.Bus.FORGE)
public final class RiderProtection {
    private RiderProtection() { }
    @SubscribeEvent public static void mount(EntityMountEvent event) {
        if (event.isDismounting() && event.getEntityMounting() instanceof Player player && player.isAlive()
                && !player.isRemoved() && event.getEntityBeingMounted() instanceof CabinEntity cabin
                && (event.getLevel().isClientSide() ? !cabin.doorsOpen() : !cabin.canExit())) {
            event.setCanceled(true);
        }
    }
}
