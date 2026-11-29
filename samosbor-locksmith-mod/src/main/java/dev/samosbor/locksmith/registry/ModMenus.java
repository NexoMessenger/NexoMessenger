package dev.samosbor.locksmith.registry;

import dev.samosbor.locksmith.SamosborLocksmithMod;
import dev.samosbor.locksmith.menu.LatheMenu;
import net.minecraft.world.inventory.MenuType;
import net.minecraftforge.common.extensions.IForgeMenuType;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public final class ModMenus {
    public static final DeferredRegister<MenuType<?>> MENUS =
            DeferredRegister.create(ForgeRegistries.MENU_TYPES, SamosborLocksmithMod.MODID);

    public static final RegistryObject<MenuType<LatheMenu>> LATHE_MENU =
            MENUS.register("lathe", () -> IForgeMenuType.create(LatheMenu::new));

    private ModMenus() {
    }
}
