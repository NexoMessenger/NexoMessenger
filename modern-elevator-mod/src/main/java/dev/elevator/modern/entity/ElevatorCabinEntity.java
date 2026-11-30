package dev.elevator.modern.entity;

import dev.elevator.modern.ModernElevatorMod;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.MobSpawnType;
import net.minecraft.world.entity.PathfinderMob;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;

public class ElevatorCabinEntity extends PathfinderMob {
    public ElevatorCabinEntity(EntityType<? extends ElevatorCabinEntity> type, Level level) {
        super(type, level);
    }

    // ... остальной код ...

    public void spawnItem() {
        // ИСПРАВЛЕНО: Используем правильную переменную из ModernElevatorMod
        this.spawnAtLocation(new ItemStack(ModernElevatorMod.CABIN_ITEM));
    }

    public static AttributeSupplier.Builder createAttributes() {
        return Mob.createMobAttributes()
                .add(Attributes.MAX_HEALTH, 20.0D)
                .add(Attributes.MOVEMENT_SPEED, 0.0D);
    }
}
