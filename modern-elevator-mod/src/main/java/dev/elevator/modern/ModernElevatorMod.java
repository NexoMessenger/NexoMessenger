package dev.elevator.modern;

import net.minecraft.core.registries.Registries;
import net.minecraft.data.worldgen.BootstapContext;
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

    public static final DeferredRegister<EntityType<?>> ENTITIES = DeferredRegister.create(ForgeRegistries.ENTITIES, MODID);
    public static final DeferredRegister<net.minecraft.world.item.Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, MODID);
    public static final DeferredRegister<net.minecraft.world.level.block.Block> BLOCKS = DeferredRegister.create(ForgeRegistries.BLOCKS, MODID);

    public static final EntityType<ElevatorCabinEntity> CABIN_ENTITY = ENTITIES.register("cabin",
            () -> EntityType.Builder.<ElevatorCabinEntity>of(ElevatorCabinEntity::new, net.minecraft.world.entity.MobSpawnType.MOB)
                    .sized(1.94F, 2.88F)
                    .build());

    public static final net.minecraft.world.item.Item.Properties ITEM_PROPERTIES = net.minecraft.world.item.Item.Properties.of();

    public static final net.minecraft.world.item.Item CABIN_ITEM = ITEMS.register("cabin_item",
            () -> new ElevatorCabinItem(ITEM_PROPERTIES));

    public static final net.minecraft.world.level.block.Block SHAFT_BUFFER = BLOCKS.register("shaft_buffer",
            () -> new ShaftBufferBlock(net.minecraft.world.level.block.BlockBehaviour.Properties.of().strength(3.0F).sound(net.minecraft.sounds.SoundEvents.IRON_BLOCK_PLACE)));

    public static final net.minecraft.world.level.block.Block GUIDE_RAIL = BLOCKS.register("guide_rail",
            () -> new GuideRailBlock(net.minecraft.world.level.block.BlockBehaviour.Properties.of().strength(1.5F).sound(net.minecraft.sounds.SoundEvents.IRON_BLOCK_PLACE)));

    public static final net.minecraft.world.level.block.Block FLOOR_SENSOR_RAIL = BLOCKS.register("floor_sensor_rail",
            () -> new FloorSensorRailBlock(net.minecraft.world.level.block.BlockBehaviour.Properties.of().strength(1.5F).sound(net.minecraft.sounds.SoundEvents.IRON_BLOCK_PLACE)));

    public static final net.minecraft.world.level.block.Block ELEVATOR_PORTAL = BLOCKS.register("elevator_portal",
            () -> new ElevatorPortalBlock(net.minecraft.world.level.block.BlockBehaviour.Properties.of().strength(2.0F).sound(net.minecraft.sounds.SoundEvents.IRON_BLOCK_PLACE)));

    public static final CreativeModeTab MODERN_ELEVATOR_CREATIVE_TAB = net.minecraftforge.registries.CreativeModeTabRegistry.register(
            new ResourceLocation(MODID, "modern_elevator"),
            () -> new net.minecraft.world.item.CreativeModeTab.Builder(CreativeModeTabs.BUILDING_BLOCKS.getRegistryName())
                    .icon(() -> new ItemStack(CABIN_ITEM))
                    .title(net.minecraft.network.chat.Component.translatable("itemGroup." + MODID))
                    .build()
    );

    public ModernElevatorMod() {
        IEventBus bus = net.minecraftforge.fml.JavaModLoader.getInstance().getModEventBus();

        ENTITIES.register(bus);
        ITEMS.register(bus);
        BLOCKS.register(bus);

        MinecraftForge.EVENT_BUS.register(this);

        // Регистрация рендереров (клиент)
        net.minecraftforge.client.event.EntityRenderersEvent.RegisterRenderers.register(bus, (context, registry) -> {
            registry.registerEntityRenderer(CABIN_ENTITY, ElevatorCabinRenderer::new);
        });

        net.minecraftforge.client.event.BlockEntityRenderersEvent.RegisterRenderers.register(bus, (context, registry) -> {
            // Рендеринг портала (если нужно)
        });

        // Регистрация креативного таба
        net.minecraftforge.registries.CreativeModeTabRegistry.register(
                new ResourceLocation(MODID, "modern_elevator"),
                () -> new net.minecraft.world.item.CreativeModeTab.Builder(CreativeModeTabs.BUILDING_BLOCKS.getRegistryName())
                        .icon(() -> new ItemStack(CABIN_ITEM))
                        .title(net.minecraft.network.chat.Component.translatable("itemGroup." + MODID))
                        .build()
        );
    }
}
