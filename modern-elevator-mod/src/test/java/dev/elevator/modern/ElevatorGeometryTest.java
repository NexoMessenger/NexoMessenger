package dev.elevator.modern;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

public class ElevatorGeometryTest {
    @Test
    public void testPortalMasterPos() {
        // Мастер-позиция портала 2×3 (part_x=0, part_y=0)
        // Шахта 2×2 находится сразу позади портала (facing = NORTH)
        // Мастер-позиция на (0, 64, 0), facing = NORTH
        // part_x=0, part_y=0
        var master = dev.elevator.modern.block.ElevatorGeometry.getPortalMasterPos(
                new net.minecraft.core.BlockPos(0, 64, 0),
                net.minecraft.core.Direction.NORTH,
                0, 0);
        assertEquals(0, master.getX());
        assertEquals(64, master.getY());
        assertEquals(0, master.getZ());

        // part_x=1, part_y=2 (верхний правый угол)
        var part12 = dev.elevator.modern.block.ElevatorGeometry.getPortalPartPos(
                new net.minecraft.core.BlockPos(0, 64, 0),
                net.minecraft.core.Direction.NORTH,
                1, 2);
        assertEquals(1, part12.getX());
        assertEquals(66, part12.getY());
        assertEquals(0, part12.getZ());
    }

    @Test
    public void testShaftCenterXZ() {
        // Шахта 2×2 за порталом (facing = NORTH)
        // Мастер-позиция портала (0, 64, 0)
        double[] center = dev.elevator.modern.block.ElevatorGeometry.getShaftCenterXZ(
                new net.minecraft.core.BlockPos(0, 64, 0),
                net.minecraft.core.Direction.NORTH);
        // Шахта должна быть на (1.5, 1.5) относительно мастера (сзади и вправо/влево)
        // Мастер (0,0), facing NORTH (0,0,-1), right WEST (-1,0,0)
        // Шахта: c00=(0-1, 64, 0+1)=( -1, 64, 1), c11=(0-1+1, 64, 0+1+1)=(0, 64, 2)
        // Центр: x=( -1 + 0 + 1 ) / 2 = 0, z=(1 + 2 + 1) / 2 = 2
        assertEquals(0.5D, center[0], 0.01D);
        assertEquals(1.5D, center[1], 0.01D);
    }

    @Test
    public void testComputeSmoothStep() {
        // Проверка плавного ускорения и замедления
        double speedStart = dev.elevator.modern.ElevatorConstants.computeSmoothStep(10.0D, 0.0D);
        assertTrue(speedStart > dev.elevator.modern.ElevatorConstants.MIN_SPEED_PER_TICK);
        assertTrue(speedStart < dev.elevator.modern.ElevatorConstants.MAX_SPEED_PER_TICK);

        double speedMid = dev.elevator.modern.ElevatorConstants.computeSmoothStep(5.0D, 5.0D);
        assertEquals(dev.elevator.modern.ElevatorConstants.MAX_SPEED_PER_TICK, speedMid, 0.001D);

        double speedEnd = dev.elevator.modern.ElevatorConstants.computeSmoothStep(0.05D, 10.0D);
        assertTrue(speedEnd < dev.elevator.modern.ElevatorConstants.MIN_SPEED_PER_TICK);
    }
}
