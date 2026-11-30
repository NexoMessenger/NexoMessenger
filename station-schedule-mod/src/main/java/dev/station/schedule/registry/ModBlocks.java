package dev.station.schedule.registry;

import dev.station.schedule.ScheduleConstants;
import dev.station.schedule.block.StationBoardBlock;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.MapColor;
import net.minecraft.world.level.material.PushReaction;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public final class ModBlocks {
    public static final DeferredRegister<Block> BLOCKS =
            DeferredRegister.create(ForgeRegistries.BLOCKS, ScheduleConstants.MODID);

    public static final RegistryObject<Block> SCHEDULE_BOARD = BLOCKS.register("schedule_board",
            () -> new StationBoardBlock(BlockBehaviour.Properties.of()
                    .mapColor(MapColor.COLOR_BLACK)
                    .strength(2.2F, 6.0F)
                    .sound(SoundType.METAL)
                    .lightLevel(state -> 7)
                    .pushReaction(PushReaction.BLOCK)
                    .noOcclusion()));

    private ModBlocks() {
    }
}
