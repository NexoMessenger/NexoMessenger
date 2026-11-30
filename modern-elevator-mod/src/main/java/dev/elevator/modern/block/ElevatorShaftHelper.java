package dev.elevator.modern.block;

import dev.elevator.modern.ModernElevatorMod;
import net.minecraft.core.BlockPos;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;

public class ElevatorShaftHelper {
    public static boolean isPortal(BlockState state) {
        // ИСПРАВЛЕНО: Используем правильную переменную из ModernElevatorMod
        return state.is(ModernElevatorMod.ELEVATOR_PORTAL);
    }

    public static boolean isFloorSensorRail(BlockState state, BlockGetter level, BlockPos pos) {
        // ИСПРАВЛЕНО: Используем правильную переменную из ModernElevatorMod
        return state.is(ModernElevatorMod.FLOOR_SENSOR_RAIL);
    }
}
