package dev.elevator.modern;

import dev.elevator.modern.block.*;
import dev.elevator.modern.client.ElevatorCabinRenderer;
import dev.elevator.modern.client.ElevatorFloorScreen;
import dev.elevator.modern.client.ElevatorPortalRenderer;
import dev.elevator.modern.entity.ElevatorCabinEntity;
import dev.elevator.modern.entity.ElevatorControlPart;
import dev.elevator.modern.item.ElevatorCabinItem;
import dev.elevator.modern.network.ElevatorNetwork;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.api.distmarker.OnlyIn;
import net.minecraftforge.common.CreativeModeTabRegistry;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.event.lifecycle.FMLClientSetupEvent;
import net.minecraftforge.fml.event.lifecycle.FMLCommonSetupEvent;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

import java.util.function.Supplier;

@Mod(ModernElevatorMod.MODID)
public class ModernElevatorMod {
    public static final String MODID = "modern_elevator";

    public static final DeferredRegister<Block> BLOCKS = DeferredRegister.create(ForgeRegistries.BLOCKS, MODID);
    public static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, MODID);
    public static final DeferredRegister<BlockEntityType<?>> BLOCK_ENTITIES = DeferredRegister.create(ForgeRegistries.BLOCK_ENTITY_TYPES, MODID);
    public static final DeferredRegister<net.minecraft.world.entity.EntityType<?>> ENTITIES = DeferredRegister.create(ForgeRegistries.ENTITIES, MODID);

    public static final RegistryObject<Block> SHAFT_BUFFER_BLOCK = BLOCKS.register("shaft_buffer",
            () -> new ShaftBufferBlock(BlockBehaviour.Properties.of().strength(3.0F).sound(SoundEvents.IRON_BLOCK_PLACE)));
    public static final RegistryObject<Block> GUIDE_RAIL_BLOCK = BLOCKS.register("guide_rail",
            () -> new GuideRailBlock(BlockBehaviour.Properties.of().strength(1.5F).sound(SoundEvents.IRON_BLOCK_PLACE)));
    public static final RegistryObject<Block> FLOOR_SENSOR_RAIL_BLOCK = BLOCKS.register("floor_sensor_rail",
            () -> new FloorSensorRailBlock(BlockBehaviour.Properties.of().strength(1.5F).sound(SoundEvents.IRON_BLOCK_PLACE)));
    public static final RegistryObject<Block> ELEVATOR_PORTAL_BLOCK = BLOCKS.register("elevator_portal",
            () -> new ElevatorPortalBlock(BlockBehaviour.Properties.of().strength(2.0F).sound(SoundEvents.IRON_BLOCK_PLACE)));

    public static final RegistryObject<Item> SHAFT_BUFFER_ITEM = ITEMS.register("shaft_buffer",
            () -> new BlockItem(SHAFT_BUFFER_BLOCK.get(), new Item.Properties()));
    public static final RegistryObject<Item> GUIDE_RAIL_ITEM = ITEMS.register("guide_rail",
            () -> new BlockItem(GUIDE_RAIL_BLOCK.get(), new Item.Properties()));
    public static final RegistryObject<Item> FLOOR_SENSOR_RAIL_ITEM = ITEMS.register("floor_sensor_rail",
            () -> new BlockItem(FLOOR_SENSOR_RAIL_BLOCK.get(), new Item.Properties()));
    public static final RegistryObject<Item> ELEVATOR_PORTAL_ITEM = ITEMS.register("elevator_portal",
            () -> new BlockItem(ELEVATOR_PORTAL_BLOCK.get(), new Item.Properties()));
    public static final RegistryObject<Item> ELEVATOR_CABIN_ITEM = ITEMS.register("elevator_cabin",
            () -> new ElevatorCabinItem(new Item.Properties().stacksTo(1)));

    public static final RegistryObject<BlockEntityType<ElevatorPortalBlockEntity>> ELEVATOR_PORTAL_BE = BLOCK_ENTITIES.register(
            "elevator_portal",
            () -> BlockEntityType.Builder.of(ElevatorPortalBlockEntity::new, ELEVATOR_PORTAL_BLOCK.get()).build(null));

    public static final RegistryObject<net.minecraft.world.entity.EntityType<ElevatorCabinEntity>> ELEVATOR_CABIN_ENTITY = ENTITIES.register(
            "elevator_cabin",
            () -> net.minecraft.world.entity.EntityType.Builder.<ElevatorCabinEntity>of(
                    ElevatorCabinEntity::new, net.minecraft.world.entity.MobSpawnType.MOB)
                    .sized(ElevatorConstants.CABIN_WIDTH, ElevatorConstants.CABIN_TOTAL_HEIGHT)
                    .clientTrackingRange(16)
                    .updateInterval(1)
                    .build(new ResourceLocation(MODID, "elevator_cabin").toString()));

    public static final ResourceLocation MODERN_ELEVATOR_TAB = new ResourceLocation(MODID, "modern_elevator");

    public ModernElevatorMod() {
        IEventBus bus = net.minecraftforge.fml.JavaModLoader.getInstance().getModEventBus();
        BLOCKS.register(bus);
        ITEMS.register(bus);
        BLOCK_ENTITIES.register(bus);
        ENTITIES.register(bus);

        bus.addListener(this::commonSetup);
        bus.addListener(this::clientSetup);
    }

    private void commonSetup(FMLCommonSetupEvent event) {
        ElevatorNetwork.register();
    }

    @OnlyIn(Dist.CLIENT)
    private void clientSetup(FMLClientSetupEvent event) {
        event.enqueueWork(() -> {
            net.minecraftforge.client.event.RenderersEvent.RegisterEntityRenderersEvent renderersEvent = new net.minecraftforge.client.event.RenderersEvent.RegisterEntityRenderersEvent();
            // В Forge 1.20.1 ручной регистратор рендеров через DeferredRegister
            net.minecraftforge.client.event.EntityRenderersEvent.RegisterRenderers.register(
                    ModernElevatorMod.ENTITIES,
                    (context, dispatcher) -> context.register(ModernElevatorMod.ELEVATOR_CABIN_ENTITY.get(),
                            (ent, d) -> new ElevatorCabinRenderer(context)));
            net.minecraftforge.client.event.BlockEntityRenderersEvent.RegisterRenderers.register(
                    ModernElevatorMod.BLOCK_ENTITIES,
                    (context, dispatcher) -> context.register(ModernElevatorMod.ELEVATOR_PORTAL_BE.get(),
                            (be, d) -> new ElevatorPortalRenderer(dispatcher)));
        });
    }

    public static CreativeModeTab MODERN_ELEVATOR_CREATIVE_TAB = CreativeModeTabRegistry.register(
            MODERN_ELEVATOR_TAB,
            () -> new CreativeModeTab.Builder()
                    .icon(() -> new ItemStack(ELEVATOR_CABIN_ITEM.get()))
                    .title(Component.translatable("itemGroup." + MODID))
                    .displayItems((displayStack, context) -> {
                        context.accept(SHAFT_BUFFER_ITEM);
                        context.accept(GUIDE_RAIL_ITEM);
                        context.accept(FLOOR_SENSOR_RAIL_ITEM);
                        context.accept(ELEVATOR_PORTAL_ITEM);
                        context.accept(ELEVATOR_CABIN_ITEM);
                    })
                    .build()
    );
}
