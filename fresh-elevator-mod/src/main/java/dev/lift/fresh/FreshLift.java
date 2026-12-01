package dev.lift.fresh;

import dev.lift.fresh.block.BufferBlock;
import dev.lift.fresh.block.CallPanelBlock;
import dev.lift.fresh.block.CallPanelEntity;
import dev.lift.fresh.block.FloorRailBlock;
import dev.lift.fresh.block.GuideRailBlock;
import dev.lift.fresh.block.LandingDoorBlock;
import dev.lift.fresh.entity.CabinEntity;
import dev.lift.fresh.item.CabinItem;
import dev.lift.fresh.item.GuideBookItem;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.ItemStack;
import dev.lift.fresh.network.LiftNetwork;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.MobCategory;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.MapColor;
import net.minecraft.world.level.material.PushReaction;
import net.minecraftforge.event.BuildCreativeModeTabContentsEvent;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.event.lifecycle.FMLCommonSetupEvent;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

@Mod(FreshLift.ID)
public final class FreshLift {
    public static final String ID = "fresh_lift";
    public static final DeferredRegister<Block> BLOCKS = DeferredRegister.create(ForgeRegistries.BLOCKS, ID);
    public static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, ID);
    public static final DeferredRegister<CreativeModeTab> TABS = DeferredRegister.create(Registries.CREATIVE_MODE_TAB, ID);
    public static final DeferredRegister<EntityType<?>> ENTITIES = DeferredRegister.create(ForgeRegistries.ENTITY_TYPES, ID);
    public static final DeferredRegister<BlockEntityType<?>> BLOCK_ENTITIES = DeferredRegister.create(ForgeRegistries.BLOCK_ENTITY_TYPES, ID);
    private static BlockBehaviour.Properties metal() {
        return BlockBehaviour.Properties.of().mapColor(MapColor.METAL).strength(2.5F).sound(SoundType.METAL).noOcclusion().pushReaction(PushReaction.BLOCK);
    }
    public static final RegistryObject<Block> GUIDE = BLOCKS.register("guide_rail", () -> new GuideRailBlock(metal()));
    public static final RegistryObject<Block> FLOOR = BLOCKS.register("floor_rail", () -> new FloorRailBlock(metal()));
    public static final RegistryObject<Block> BUFFER = BLOCKS.register("buffer", () -> new BufferBlock(metal()));
    public static final RegistryObject<Block> CALL_PANEL = BLOCKS.register("call_panel", () -> new CallPanelBlock(metal()));
    public static final RegistryObject<Block> LANDING_DOOR = BLOCKS.register("landing_door", () -> new LandingDoorBlock(metal()));
    public static final RegistryObject<BlockEntityType<CallPanelEntity>> CALL_PANEL_ENTITY = BLOCK_ENTITIES.register("call_panel", () -> BlockEntityType.Builder.of(CallPanelEntity::new, CALL_PANEL.get()).build(null));
    public static final RegistryObject<Item> GUIDE_ITEM = ITEMS.register("guide_rail", () -> new BlockItem(GUIDE.get(), new Item.Properties()));
    public static final RegistryObject<Item> FLOOR_ITEM = ITEMS.register("floor_rail", () -> new BlockItem(FLOOR.get(), new Item.Properties()));
    public static final RegistryObject<Item> BUFFER_ITEM = ITEMS.register("buffer", () -> new BlockItem(BUFFER.get(), new Item.Properties()));
    public static final RegistryObject<Item> CALL_PANEL_ITEM = ITEMS.register("call_panel", () -> new BlockItem(CALL_PANEL.get(), new Item.Properties()));
    public static final RegistryObject<Item> LANDING_DOOR_ITEM = ITEMS.register("landing_door", () -> new BlockItem(LANDING_DOOR.get(), new Item.Properties()));
    public static final RegistryObject<Item> CABIN_ITEM = ITEMS.register("cabin", () -> new CabinItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> GUIDE_BOOK = ITEMS.register("guide_book", () -> new GuideBookItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<CreativeModeTab> TAB = TABS.register("elevator", () -> CreativeModeTab.builder()
        .title(Component.translatable("itemGroup.fresh_lift.elevator"))
        .icon(() -> new ItemStack(CABIN_ITEM.get()))
        .displayItems((params, output) -> {
            output.accept(GUIDE_BOOK.get()); output.accept(GUIDE_ITEM.get()); output.accept(FLOOR_ITEM.get());
            output.accept(BUFFER_ITEM.get()); output.accept(CALL_PANEL_ITEM.get()); output.accept(LANDING_DOOR_ITEM.get()); output.accept(CABIN_ITEM.get());
        }).build());
    public static final RegistryObject<EntityType<CabinEntity>> CABIN = ENTITIES.register("cabin", () ->
            EntityType.Builder.<CabinEntity>of(CabinEntity::new, MobCategory.MISC)
                    .sized(1.9F, 2.8F).clientTrackingRange(10).updateInterval(1).build(ID + ":cabin"));

    public FreshLift() {
        IEventBus bus = FMLJavaModLoadingContext.get().getModEventBus();
        BLOCKS.register(bus); ITEMS.register(bus); TABS.register(bus); ENTITIES.register(bus); BLOCK_ENTITIES.register(bus);
        bus.addListener(this::setup);
    }
    private void setup(FMLCommonSetupEvent event) { event.enqueueWork(LiftNetwork::register); }
}
