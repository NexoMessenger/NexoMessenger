package dev.station.schedule.block;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;

/**
 * Чистая геометрия многоблочного табло 4×2 без обращения к реестрам блоков.
 */
public final class BoardGeometry {
    private BoardGeometry() {
    }

    /**
     * Направление слева направо вдоль лицевой стороны табло при взгляде игрока на экран.
     */
    public static Direction getRightDirection(Direction facing) {
        return facing.getCounterClockWise();
    }

    public static BlockPos getMasterPos(BlockPos pos, Direction facing, int partX, int partY) {
        Direction right = getRightDirection(facing);
        return pos.relative(right.getOpposite(), partX).below(partY);
    }

    public static BlockPos getPartPos(BlockPos masterPos, Direction facing, int partX, int partY) {
        return masterPos.relative(getRightDirection(facing), partX).above(partY);
    }
}
