package dev.samosbor.locksmith.registry;

import dev.samosbor.locksmith.SamosborLocksmithMod;
import dev.samosbor.locksmith.block.LatheBlock;
import dev.samosbor.locksmith.block.ConveyorBlock;
import dev.samosbor.locksmith.block.TerminalBlock;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.MapColor;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public final class ModBlocks {
    public static final DeferredRegister<Block> BLOCKS =
            DeferredRegister.create(ForgeRegistries.BLOCKS, SamosborLocksmithMod.MODID);

    public static final RegistryObject<Block> TERMINAL = BLOCKS.register("terminal",
            () -> new TerminalBlock(BlockBehaviour.Properties.of()
                    .mapColor(MapColor.COLOR_GRAY)
                    .strength(2.0F, 6.0F)
                    .sound(SoundType.METAL)
                    .lightLevel(state -> 4)
                    .noOcclusion()));

    public static final RegistryObject<Block> LATHE = BLOCKS.register("lathe",
            () -> new LatheBlock(BlockBehaviour.Properties.of()
                    .mapColor(MapColor.COLOR_GREEN)
                    .strength(2.5F, 6.0F)
                    .sound(SoundType.ANVIL)
                    .noOcclusion()));

    public static final RegistryObject<Block> INTAKE = BLOCKS.register("intake",
            () -> new ConveyorBlock(BlockBehaviour.Properties.of().mapColor(MapColor.COLOR_GRAY).strength(2.0F, 6.0F).sound(SoundType.METAL).noOcclusion(), true));
    public static final RegistryObject<Block> CONVEYOR = BLOCKS.register("conveyor",
            () -> new ConveyorBlock(BlockBehaviour.Properties.of().mapColor(MapColor.COLOR_GRAY).strength(2.0F, 6.0F).sound(SoundType.METAL).noOcclusion(), false));

    private ModBlocks() {
    }
}
