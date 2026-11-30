package dev.elevator.modern.block;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;

/**
 * Чистая геометрия шахты 2×2 и портала 2×3 без обращения к реестрам блоков.
 */
public final class ElevatorGeometry {
    private ElevatorGeometry() {
    }

    /**
     * Направление слева направо при взгляде снаружи из холла на двери портала.
     */
    public static Direction getRightDirection(Direction facing) {
        return facing.getCounterClockWise();
    }

    public static BlockPos getPortalMasterPos(BlockPos pos, Direction facing, int partX, int partY) {
        Direction right = getRightDirection(facing);
        return pos.relative(right.getOpposite(), partX).below(partY);
    }

    public static BlockPos getPortalPartPos(BlockPos masterPos, Direction facing, int partX, int partY) {
        return masterPos.relative(getRightDirection(facing), partX).above(partY);
    }

    /**
     * Точный центр (X, Z) шахты 2×2, расположенной сразу позади портала (part_x = 0..1).
     */
    public static double[] getShaftCenterXZ(BlockPos portalMasterPos, Direction facing) {
        Direction back = facing.getOpposite();
        Direction right = getRightDirection(facing);
        BlockPos c00 = portalMasterPos.relative(back, 1);
        BlockPos c11 = portalMasterPos.relative(back, 2).relative(right, 1);
        double cx = (c00.getX() + c11.getX() + 1.0D) * 0.5D;
        double cz = (c00.getZ() + c11.getZ() + 1.0D) * 0.5D;
        return new double[]{cx, cz};
    }
}
