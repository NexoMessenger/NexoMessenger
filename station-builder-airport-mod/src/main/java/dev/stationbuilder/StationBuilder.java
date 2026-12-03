package dev.stationbuilder;

import net.minecraft.core.registries.Registries;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.network.chat.Component;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

@Mod(StationBuilder.ID)
public final class StationBuilder {
    public static final String ID = "station_builder";
    private static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, ID);
    private static final DeferredRegister<CreativeModeTab> TABS = DeferredRegister.create(Registries.CREATIVE_MODE_TAB, ID);
    public static final RegistryObject<Item> TOOL = ITEMS.register("builder", () -> new BuilderItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<CreativeModeTab> TAB = TABS.register("builder", () -> CreativeModeTab.builder()
        .title(Component.translatable("itemGroup.station_builder")).icon(() -> new ItemStack(TOOL.get()))
        .displayItems((p, out) -> out.accept(TOOL.get())).build());
    public StationBuilder() {
        var bus = FMLJavaModLoadingContext.get().getModEventBus();
        ITEMS.register(bus); TABS.register(bus); Network.register();
    }
}
