package dev.samosbor.locksmith.client;

import dev.samosbor.locksmith.registry.ModMenus;
import dev.samosbor.locksmith.registry.ModBlockEntities;
import net.minecraft.client.renderer.blockentity.BlockEntityRenderers;
import net.minecraft.client.gui.screens.MenuScreens;
import net.minecraftforge.fml.event.lifecycle.FMLClientSetupEvent;

public final class ClientModEvents {
    private ClientModEvents() {
    }

    public static void onClientSetup(FMLClientSetupEvent event) {
        event.enqueueWork(() -> {
            MenuScreens.register(ModMenus.LATHE_MENU.get(), LatheScreen::new);
            BlockEntityRenderers.register(ModBlockEntities.CONVEYOR_BE.get(), ConveyorRenderer::new);
        });
    }
}
