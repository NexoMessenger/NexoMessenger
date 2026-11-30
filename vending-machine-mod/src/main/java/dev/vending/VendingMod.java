package dev.vending;

import dev.vending.block.VendingBlock;
import dev.vending.block.VendingGlowEntity;
import dev.vending.menu.VendingMenu;
import dev.vending.network.VendingNetwork;
import net.minecraft.world.food.FoodProperties;
import net.minecraft.world.inventory.MenuType;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.MapColor;
import net.minecraft.world.level.material.PushReaction;
import net.minecraftforge.common.extensions.IForgeMenuType;
import net.minecraftforge.event.BuildCreativeModeTabContentsEvent;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.event.lifecycle.FMLCommonSetupEvent;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

@Mod(VendingMod.ID)
public final class VendingMod {
    public static final String ID = "vending_fresh";
    public static final DeferredRegister<Block> BLOCKS = DeferredRegister.create(ForgeRegistries.BLOCKS, ID);
    public static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, ID);
    public static final DeferredRegister<MenuType<?>> MENUS = DeferredRegister.create(ForgeRegistries.MENU_TYPES, ID);
    public static final DeferredRegister<BlockEntityType<?>> BLOCK_ENTITIES = DeferredRegister.create(ForgeRegistries.BLOCK_ENTITY_TYPES, ID);
    public static final RegistryObject<Block> MACHINE = BLOCKS.register("machine", () -> new VendingBlock(BlockBehaviour.Properties.of()
            .mapColor(MapColor.METAL).strength(3.0F, 6.0F).sound(SoundType.METAL).noOcclusion()
            .lightLevel(state -> 12).pushReaction(PushReaction.BLOCK)));
    public static final RegistryObject<BlockEntityType<VendingGlowEntity>> GLOW_ENTITY = BLOCK_ENTITIES.register("glow", () -> BlockEntityType.Builder.of(VendingGlowEntity::new, MACHINE.get()).build(null));
    public static final RegistryObject<Item> MACHINE_ITEM = ITEMS.register("machine", () -> new BlockItem(MACHINE.get(), new Item.Properties()));
    public static final RegistryObject<Item> CHIPS = ITEMS.register("crispy_chips", () -> new Item(new Item.Properties().food(food(4, 0.3f))));
    public static final RegistryObject<Item> BAR = ITEMS.register("chocolate_bar", () -> new Item(new Item.Properties().food(food(3, 0.4f))));
    public static final RegistryObject<Item> COOKIE = ITEMS.register("butter_cookie", () -> new Item(new Item.Properties().food(food(3, 0.3f))));
    public static final RegistryObject<Item> LEMON = ITEMS.register("lemon_soda", () -> new SodaItem(new Item.Properties().stacksTo(16).food(food(2, 0.1f))));
    public static final RegistryObject<Item> BERRY = ITEMS.register("berry_soda", () -> new SodaItem(new Item.Properties().stacksTo(16).food(food(2, 0.1f))));
    public static final RegistryObject<MenuType<VendingMenu>> MENU = MENUS.register("machine", () -> IForgeMenuType.create(VendingMenu::new));
    private static FoodProperties food(int nutrition, float saturation) { return new FoodProperties.Builder().nutrition(nutrition).saturationMod(saturation).build(); }
    public VendingMod() {
        IEventBus bus = FMLJavaModLoadingContext.get().getModEventBus();
        BLOCKS.register(bus); ITEMS.register(bus); MENUS.register(bus); BLOCK_ENTITIES.register(bus);
        bus.addListener(this::setup); bus.addListener(this::creative);
    }
    private void setup(FMLCommonSetupEvent event) { event.enqueueWork(VendingNetwork::register); }
    private void creative(BuildCreativeModeTabContentsEvent event) {
        if (event.getTabKey() == CreativeModeTabs.FUNCTIONAL_BLOCKS) event.accept(MACHINE_ITEM);
        if (event.getTabKey() == CreativeModeTabs.FOOD_AND_DRINKS) {
            event.accept(CHIPS); event.accept(BAR); event.accept(COOKIE); event.accept(LEMON); event.accept(BERRY);
        }
    }
}
