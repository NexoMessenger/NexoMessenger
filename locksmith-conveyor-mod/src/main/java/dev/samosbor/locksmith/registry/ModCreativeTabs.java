package dev.samosbor.locksmith.registry;

import dev.samosbor.locksmith.SamosborLocksmithMod;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.RegistryObject;

public final class ModCreativeTabs {
    public static final DeferredRegister<CreativeModeTab> CREATIVE_TABS =
            DeferredRegister.create(Registries.CREATIVE_MODE_TAB, SamosborLocksmithMod.MODID);

    public static final RegistryObject<CreativeModeTab> LOCKSMITH_TAB =
            CREATIVE_TABS.register("locksmith_tab", () -> CreativeModeTab.builder()
                    .title(Component.translatable("itemGroup.samosbor_locksmith"))
                    .icon(() -> new ItemStack(ModItems.LATHE.get()))
                    .displayItems((params, output) -> {
                        output.accept(ModItems.TERMINAL.get());
                        output.accept(ModItems.INTAKE.get());
                        output.accept(ModItems.CONVEYOR.get());
                        output.accept(ModItems.LATHE.get());
                        output.accept(ModItems.RADIATOR.get());
                        output.accept(ModItems.LAMP.get());
                        output.accept(ModItems.TOILET.get());
                        output.accept(ModItems.PIPE.get());
                        output.accept(ModItems.CHAIR.get());
                    })
                    .build());

    private ModCreativeTabs() {
    }
}
