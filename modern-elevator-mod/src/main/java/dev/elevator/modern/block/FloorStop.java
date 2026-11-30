package dev.elevator.modern.block;

import net.minecraft.core.BlockPos;
import org.jetbrains.annotations.Nullable;

public record FloorStop(int floorNumber, int floorY, @Nullable BlockPos portalMasterPos) {
}
