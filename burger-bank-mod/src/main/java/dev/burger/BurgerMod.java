package dev.burger;

import dev.burger.block.DeviceBlock;
import dev.burger.block.OrderBoardBlock;
import dev.burger.block.OrderBoardEntity;
import dev.burger.menu.DeviceMenu;
import dev.burger.network.Channel;
import net.minecraft.world.food.FoodProperties;
import net.minecraft.world.inventory.MenuType;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.entity.BlockEntityType;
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

@Mod(BurgerMod.ID)
public final class BurgerMod {
    public static final String ID = "burger_bank";
    public static final DeferredRegister<Block> BLOCKS=DeferredRegister.create(ForgeRegistries.BLOCKS,ID);
    public static final DeferredRegister<Item> ITEMS=DeferredRegister.create(ForgeRegistries.ITEMS,ID);
    public static final DeferredRegister<BlockEntityType<?>> BLOCK_ENTITIES=DeferredRegister.create(ForgeRegistries.BLOCK_ENTITY_TYPES,ID);
    public static final DeferredRegister<MenuType<?>> MENUS=DeferredRegister.create(ForgeRegistries.MENU_TYPES,ID);
    private static BlockBehaviour.Properties props() { return BlockBehaviour.Properties.of().mapColor(MapColor.METAL).strength(3f,6f).sound(SoundType.METAL).noOcclusion().lightLevel(s -> 8).pushReaction(PushReaction.BLOCK); }
    public static final RegistryObject<Block> ATM=BLOCKS.register("atm",()->new DeviceBlock(props(),DeviceBlock.Kind.ATM,true));
    public static final RegistryObject<Block> KIOSK=BLOCKS.register("kiosk",()->new DeviceBlock(props(),DeviceBlock.Kind.KIOSK,true));
    public static final RegistryObject<Block> PAYMENT=BLOCKS.register("payment",()->new DeviceBlock(props(),DeviceBlock.Kind.PAYMENT,false));
    public static final RegistryObject<Block> PICKUP=BLOCKS.register("pickup",()->new DeviceBlock(props(),DeviceBlock.Kind.PICKUP,false));
    public static final RegistryObject<Block> BOARD=BLOCKS.register("order_board",()->new OrderBoardBlock(props()));
    public static final RegistryObject<BlockEntityType<OrderBoardEntity>> BOARD_ENTITY=BLOCK_ENTITIES.register("order_board",()->BlockEntityType.Builder.of(OrderBoardEntity::new, BOARD.get()).build(null));
    public static final RegistryObject<Item> ATM_ITEM=itemBlock("atm",ATM);
    public static final RegistryObject<Item> KIOSK_ITEM=itemBlock("kiosk",KIOSK);
    public static final RegistryObject<Item> PAYMENT_ITEM=itemBlock("payment",PAYMENT);
    public static final RegistryObject<Item> PICKUP_ITEM=itemBlock("pickup",PICKUP);
    public static final RegistryObject<Item> BOARD_ITEM=itemBlock("order_board",BOARD);
    public static final RegistryObject<Item> CARD=ITEMS.register("bank_card",()->new BankCard(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> BURGER=ITEMS.register("burger",()->new Item(new Item.Properties().food(new FoodProperties.Builder().nutrition(7).saturationMod(.6f).build())));
    public static final RegistryObject<Item> FRIES=ITEMS.register("fries",()->new Item(new Item.Properties().food(new FoodProperties.Builder().nutrition(4).saturationMod(.3f).build())));
    public static final RegistryObject<Item> DRINK=ITEMS.register("drink",()->new DrinkItem(new Item.Properties().stacksTo(16).food(new FoodProperties.Builder().nutrition(2).saturationMod(.1f).build())));
    public static final RegistryObject<MenuType<DeviceMenu>> MENU=MENUS.register("device",()->IForgeMenuType.create(DeviceMenu::new));
    private static RegistryObject<Item> itemBlock(String n,RegistryObject<Block> b) { return ITEMS.register(n,()->new BlockItem(b.get(),new Item.Properties())); }
    public BurgerMod() {
        IEventBus bus=FMLJavaModLoadingContext.get().getModEventBus(); BLOCKS.register(bus);ITEMS.register(bus);MENUS.register(bus);BLOCK_ENTITIES.register(bus);
        bus.addListener(this::setup);bus.addListener(this::creative);
    }
    private void setup(FMLCommonSetupEvent e) { e.enqueueWork(Channel::register); }
    private void creative(BuildCreativeModeTabContentsEvent e) {
        if(e.getTabKey()==CreativeModeTabs.FUNCTIONAL_BLOCKS) { e.accept(ATM_ITEM);e.accept(KIOSK_ITEM);e.accept(PAYMENT_ITEM);e.accept(PICKUP_ITEM);e.accept(BOARD_ITEM); }
        if(e.getTabKey()==CreativeModeTabs.FOOD_AND_DRINKS){e.accept(BURGER);e.accept(FRIES);e.accept(DRINK);}
    }
}
