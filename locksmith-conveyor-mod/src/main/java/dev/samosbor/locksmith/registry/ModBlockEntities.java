package dev.samosbor.locksmith.registry;

import dev.samosbor.locksmith.SamosborLocksmithMod;
import dev.samosbor.locksmith.blockentity.LatheBlockEntity;
import dev.samosbor.locksmith.blockentity.ConveyorBlockEntity;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public final class ModBlockEntities {
    public static final DeferredRegister<BlockEntityType<?>> BLOCK_ENTITIES =
            DeferredRegister.create(ForgeRegistries.BLOCK_ENTITY_TYPES, SamosborLocksmithMod.MODID);

    @SuppressWarnings("ConstantConditions")
    public static final RegistryObject<BlockEntityType<LatheBlockEntity>> LATHE_BE =
            BLOCK_ENTITIES.register("lathe",
                    () -> BlockEntityType.Builder.of(LatheBlockEntity::new, ModBlocks.LATHE.get()).build(null));

    @SuppressWarnings("ConstantConditions")
    public static final RegistryObject<BlockEntityType<ConveyorBlockEntity>> CONVEYOR_BE =
            BLOCK_ENTITIES.register("conveyor", () -> BlockEntityType.Builder.of(ConveyorBlockEntity::new, ModBlocks.INTAKE.get(), ModBlocks.CONVEYOR.get()).build(null));

    private ModBlockEntities() {
    }
}
