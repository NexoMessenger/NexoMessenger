package dev.station.schedule.registry;

import dev.station.schedule.ScheduleConstants;
import dev.station.schedule.item.ScheduleRemoteItem;
import dev.station.schedule.item.StationBoardBlockItem;
import net.minecraft.world.item.Item;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public final class ModItems {
    public static final DeferredRegister<Item> ITEMS =
            DeferredRegister.create(ForgeRegistries.ITEMS, ScheduleConstants.MODID);

    public static final RegistryObject<Item> SCHEDULE_BOARD = ITEMS.register("schedule_board",
            () -> new StationBoardBlockItem(ModBlocks.SCHEDULE_BOARD.get(), new Item.Properties()));

    public static final RegistryObject<Item> SCHEDULE_REMOTE = ITEMS.register("schedule_remote",
            () -> new ScheduleRemoteItem(new Item.Properties().stacksTo(1)));

    private ModItems() {
    }
}
