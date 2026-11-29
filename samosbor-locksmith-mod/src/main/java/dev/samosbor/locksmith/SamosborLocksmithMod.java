package dev.samosbor.locksmith;

import dev.samosbor.locksmith.client.ClientModEvents;
import dev.samosbor.locksmith.command.TerminalCommand;
import dev.samosbor.locksmith.registry.ModBlockEntities;
import dev.samosbor.locksmith.registry.ModBlocks;
import dev.samosbor.locksmith.registry.ModCreativeTabs;
import dev.samosbor.locksmith.registry.ModItems;
import dev.samosbor.locksmith.registry.ModMenus;
import dev.samosbor.locksmith.registry.ModSounds;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.RegisterCommandsEvent;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.fml.DistExecutor;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;

@Mod(SamosborLocksmithMod.MODID)
public class SamosborLocksmithMod {
    public static final String MODID = "samosbor_locksmith";

    public SamosborLocksmithMod() {
        IEventBus modEventBus = FMLJavaModLoadingContext.get().getModEventBus();

        ModSounds.SOUNDS.register(modEventBus);
        ModBlocks.BLOCKS.register(modEventBus);
        ModItems.ITEMS.register(modEventBus);
        ModBlockEntities.BLOCK_ENTITIES.register(modEventBus);
        ModMenus.MENUS.register(modEventBus);
        ModCreativeTabs.CREATIVE_TABS.register(modEventBus);

        DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> () ->
                modEventBus.addListener(ClientModEvents::onClientSetup));

        MinecraftForge.EVENT_BUS.addListener(this::onRegisterCommands);
    }

    private void onRegisterCommands(RegisterCommandsEvent event) {
        TerminalCommand.register(event.getDispatcher());
    }
}
