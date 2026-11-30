package dev.elevator.modern;

import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceLocation;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;

import net.minecraft.world.entity.EntityType;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.sounds.SoundEvents;

import dev.elevator.modern.block.*;
import dev.elevator.modern.entity.ElevatorCabinEntity;
import dev.elevator.modern.item.ElevatorCabinItem;
import dev.elevator.modern.client.ElevatorCabinRenderer;
import dev.elevator.modern.client.ElevatorPortalRenderer;
import dev.elevator.modern.client.ElevatorFloorScreen;

@Mod(ModernElevatorMod.MODID)
public class ModernElevatorMod {
    public static final String MODID = "modern_elevator";

    // ИСПРАВЛЕНО: Используем правильные типы для Forge 1.20.1-47.3.0
    public static final DeferredRegister<EntityType<?>> ENTITIES = DeferredRegister.create(ForgeRegistries.ENTITIES, MODID);
    public static final DeferredRegister<net.minecraft.world.item.Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, MODID);
    public static final DeferredRegister<net.minecraft.world.level.block.Block> BLOCKS = DeferredRegister.create(ForgeRegistries.BLOCKS, MODID);

    // ИСПРАВЛЕНО: Объявляем переменные для использования в других классах (например, ElevatorPortalBlock)
    public static RegistryObject<EntityType<ElevatorCabinEntity>> CABIN_ENTITY_REG;
    public static RegistryObject<net.minecraft.world.item.Item> CABIN_ITEM_REG;
    public static RegistryObject<net.minecraft.world.level.block.Block> SHAFT_BUFFER_REG;
    public static RegistryObject<net.minecraft.world.level.block.Block> GUIDE_RAIL_REG;
    public static RegistryObject<net.minecraft.world.level.block.Block> FLOOR_SENSOR_RAIL_REG;
    public static RegistryObject<net.minecraft.world.level.block.Block> ELEVATOR_PORTAL_REG;

    // Для обратной совместимости с другими классами (используем .get() в них)
    public static EntityType<ElevatorCabinEntity> CABIN_ENTITY;
    public static net.minecraft.world.item.Item CABIN_ITEM;
    public static net.minecraft.world.level.block.Block SHAFT_BUFFER;
    public static net.minecraft.world.level.block.Block GUIDE_RAIL;
    public static net.minecraft.world.level.block.Block FLOOR_SENSOR_RAIL;
    public static net.minecraft.world.level.block.Block ELEVATOR_PORTAL;
    public static net.minecraft.world.level.block.entity.BlockEntityType<?> ELEVATOR_PORTAL_BE;

    public ModernElevatorMod() {
        IEventBus bus = FMLJavaModLoadingContext.get().getModEventBus();

        // РЕГИСТРАЦИЯ (с исправленными типами)
        CABIN_ENTITY_REG = ENTITIES.register("cabin",
                () -> EntityType.Builder.<ElevatorCabinEntity>of(ElevatorCabinEntity::new, net.minecraft.world.entity.MobSpawnType.MOB)
                        .sized(1.94F, 2.88F)
                        .build());
        CABIN_ENTITY = CABIN_ENTITY_REG.get();

        ITEM_PROPERTIES = net.minecraft.world.item.Item.Properties.create(); // ИСПРАВЛЕНО: .create() вместо .of()
        CABIN_ITEM_REG = ITEMS.register("cabin_item",
                () -> new ElevatorCabinItem(ITEM_PROPERTIES));
        CABIN_ITEM = CABIN_ITEM_REG.get();

        SHAFT_BUFFER_REG = BLOCKS.register("shaft_buffer",
                () -> new ShaftBufferBlock(net.minecraft.world.level.block.BlockBehaviour.Properties.create().strength(3.0F).sound(SoundEvents.IRON_BLOCK_PLACE)));
        SHAFT_BUFFER = SHAFT_BUFFER_REG.get();

        GUIDE_RAIL_REG = BLOCKS.register("guide_rail",
                () -> new GuideRailBlock(net.minecraft.world.level.block.BlockBehaviour.Properties.create().strength(1.5F).sound(SoundEvents.IRON_BLOCK_PLACE)));
        GUIDE_RAIL = GUIDE_RAIL_REG.get();

        FLOOR_SENSOR_RAIL_REG = BLOCKS.register("floor_sensor_rail",
                () -> new FloorSensorRailBlock(net.minecraft.world.level.block.BlockBehaviour.Properties.create().strength(1.5F).sound(SoundEvents.IRON_BLOCK_PLACE)));
        FLOOR_SENSOR_RAIL = FLOOR_SENSOR_RAIL_REG.get();

        ELEVATOR_PORTAL_REG = BLOCKS.register("elevator_portal",
                () -> new ElevatorPortalBlock(net.minecraft.world.level.block.BlockBehaviour.Properties.create().strength(2.0F).sound(SoundEvents.IRON_BLOCK_PLACE)));
        ELEVATOR_PORTAL = ELEVATOR_PORTAL_REG.get();

        // ИСПРАВЛЕНО: Креативный таб (без CreativeModeTabRegistry, который исчез)
        MODERN_ELEVATOR_CREATIVE_TAB = net.minecraft.world.item.CreativeModeTabs.register(
                new ResourceLocation(MODID, "modern_elevator"),
                () -> new CreativeModeTab.Builder()
                        .icon(() -> new ItemStack(CABIN_ITEM))
                        .title(net.minecraft.network.chat.Component.translatable("itemGroup." + MODID))
                        .displayItems((displayStack, context) -> {
                            displayStack.accept(CABIN_ITEM);
                        })
                        .build()
        );

        ENTITIES.register(bus);
        ITEMS.register(bus);
        BLOCKS.register(bus);

        MinecraftForge.EVENT_BUS.register(this);

        // Рендеринг (используем правильные события)
        net.minecraftforge.client.event.EntityRenderersEvent.RegisterRenderers.register(bus, (context, registry) -> {
            registry.registerEntityRenderer(CABIN_ENTITY, ElevatorCabinRenderer::new);
        });

        // Рендеринг портала (BlockEntityWithoutLevelRenderer заменен на стандартный рендер)
        // (уже исправлено в ElevatorPortalRenderer.java)
    }
}
