package dev.station.schedule.registry;

import dev.station.schedule.ScheduleConstants;
import dev.station.schedule.blockentity.StationBoardBlockEntity;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public final class ModBlockEntities {
    public static final DeferredRegister<BlockEntityType<?>> BLOCK_ENTITIES =
            DeferredRegister.create(ForgeRegistries.BLOCK_ENTITY_TYPES, ScheduleConstants.MODID);

    public static final RegistryObject<BlockEntityType<StationBoardBlockEntity>> SCHEDULE_BOARD_BE =
            BLOCK_ENTITIES.register("schedule_board",
                    () -> BlockEntityType.Builder.of(
                            StationBoardBlockEntity::new,
                            ModBlocks.SCHEDULE_BOARD.get()
                    ).build(null));

    private ModBlockEntities() {
    }
}
