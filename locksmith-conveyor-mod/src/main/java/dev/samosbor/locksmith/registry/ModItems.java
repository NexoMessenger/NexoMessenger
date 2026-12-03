package dev.samosbor.locksmith.registry;

import dev.samosbor.locksmith.SamosborLocksmithMod;
import dev.samosbor.locksmith.item.CraftedOrderItem;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.Item;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public final class ModItems {
    public static final DeferredRegister<Item> ITEMS =
            DeferredRegister.create(ForgeRegistries.ITEMS, SamosborLocksmithMod.MODID);

    public static final RegistryObject<Item> TERMINAL = ITEMS.register("terminal",
            () -> new BlockItem(ModBlocks.TERMINAL.get(), new Item.Properties()));

    public static final RegistryObject<Item> LATHE = ITEMS.register("lathe",
            () -> new BlockItem(ModBlocks.LATHE.get(), new Item.Properties()));

    public static final RegistryObject<Item> INTAKE = ITEMS.register("intake", () -> new BlockItem(ModBlocks.INTAKE.get(), new Item.Properties()));
    public static final RegistryObject<Item> CONVEYOR = ITEMS.register("conveyor", () -> new BlockItem(ModBlocks.CONVEYOR.get(), new Item.Properties()));

    public static final RegistryObject<Item> RADIATOR = ITEMS.register("radiator",
            () -> new CraftedOrderItem(new Item.Properties().stacksTo(1)));

    public static final RegistryObject<Item> LAMP = ITEMS.register("lamp",
            () -> new CraftedOrderItem(new Item.Properties().stacksTo(1)));

    public static final RegistryObject<Item> TOILET = ITEMS.register("toilet",
            () -> new CraftedOrderItem(new Item.Properties().stacksTo(1)));

    public static final RegistryObject<Item> PIPE = ITEMS.register("pipe",
            () -> new CraftedOrderItem(new Item.Properties().stacksTo(1)));

    public static final RegistryObject<Item> CHAIR = ITEMS.register("chair",
            () -> new CraftedOrderItem(new Item.Properties().stacksTo(1)));

    private ModItems() {
    }
}
