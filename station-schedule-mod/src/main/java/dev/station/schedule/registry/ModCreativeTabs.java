package dev.station.schedule.registry;

import dev.station.schedule.ScheduleConstants;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.RegistryObject;

public final class ModCreativeTabs {
    public static final DeferredRegister<CreativeModeTab> CREATIVE_TABS =
            DeferredRegister.create(Registries.CREATIVE_MODE_TAB, ScheduleConstants.MODID);

    public static final RegistryObject<CreativeModeTab> STATION_SCHEDULE_TAB =
            CREATIVE_TABS.register("station_schedule_tab", () -> CreativeModeTab.builder()
                    .title(Component.translatable("itemGroup.station_schedule"))
                    .icon(() -> new ItemStack(ModItems.SCHEDULE_REMOTE.get()))
                    .displayItems((params, output) -> {
                        output.accept(ModItems.SCHEDULE_BOARD.get());
                        output.accept(ModItems.SCHEDULE_REMOTE.get());
                    })
                    .build());

    private ModCreativeTabs() {
    }
}
