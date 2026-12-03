package dev.samosbor.locksmith.registry;

import dev.samosbor.locksmith.SamosborLocksmithMod;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvent;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public final class ModSounds {
    public static final DeferredRegister<SoundEvent> SOUNDS =
            DeferredRegister.create(ForgeRegistries.SOUND_EVENTS, SamosborLocksmithMod.MODID);

    public static final RegistryObject<SoundEvent> LATHE_WORK = SOUNDS.register("lathe_work",
            () -> SoundEvent.createVariableRangeEvent(new ResourceLocation(SamosborLocksmithMod.MODID, "lathe_work")));

    private ModSounds() {
    }
}
