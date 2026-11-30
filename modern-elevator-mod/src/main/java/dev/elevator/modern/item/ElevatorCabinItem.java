package dev.elevator.modern.item;

import dev.elevator.modern.ModernElevatorMod;
import dev.elevator.modern.entity.ElevatorCabinEntity;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;

public class ElevatorCabinItem extends Item {
    public ElevatorCabinItem(Properties properties) {
        super(properties);
    }

    @Override
    public InteractionResult useOn(UseOnContext context) {
        Level level = context.getLevel();
        if (!level.isClientSide()) {
            // ИСПРАВЛЕНО: Используем правильную переменную из ModernElevatorMod
            ElevatorCabinEntity cabin = ModernElevatorMod.CABIN_ENTITY.create(level);
            if (cabin != null) {
                cabin.moveTo(context.getClickedPos(), 0.0F, 0.0F);
                level.addFreshEntity(cabin);
            }
        }
        return InteractionResult.SUCCESS;
    }
}
