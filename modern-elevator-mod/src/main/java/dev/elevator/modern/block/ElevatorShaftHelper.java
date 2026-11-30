package dev.elevator.modern.block;

import dev.elevator.modern.ModernElevatorMod;
import dev.elevator.modern.entity.ElevatorCabinEntity;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.util.Mth;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import org.jetbrains.annotations.Nullable;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public final class ElevatorShaftHelper {
    private ElevatorShaftHelper() {
    }

    /**
     * Возвращает 4 координаты (X, Z) блоков внутри шахты 2×2 вокруг центра (centerX, centerZ).
     */
    public static BlockPos[] getShaftColumnFootprint(double centerX, double centerZ, int y) {
        int minX = Mth.floor(centerX - 0.5D);
        int minZ = Mth.floor(centerZ - 0.5D);
        return new BlockPos[]{
                new BlockPos(minX, y, minZ),
                new BlockPos(minX + 1, y, minZ),
                new BlockPos(minX, y, minZ + 1),
                new BlockPos(minX + 1, y, minZ + 1)
        };
    }

    /**
     * Вычисляет master-позицию портала (part_x=0, part_y=0) на высоте y для шахты с центром (centerX, centerZ).
     */
    public static BlockPos getExpectedPortalMasterPos(double centerX, double centerZ, Direction facing, int y) {
        // Из центра шахты шагаем на 1.5 блока в сторону facing и на 0.5 блока влево (противоположно right)
        Direction right = ElevatorGeometry.getRightDirection(facing);
        double px = centerX + facing.getStepX() * 1.5D - right.getStepX() * 0.5D;
        double pz = centerZ + facing.getStepZ() * 1.5D - right.getStepZ() * 0.5D;
        return new BlockPos(Mth.floor(px), y, Mth.floor(pz));
    }

    /**
     * Проверяет, есть ли в шахте направляющие рельсы или буфер приямка между minY и maxY.
     */
    public static boolean hasGuideRailsInShaft(Level level, double centerX, double centerZ, int minY, int maxY) {
        int low = Math.max(level.getMinBuildHeight(), Math.min(minY, maxY) - 2);
        int high = Math.min(level.getMaxBuildHeight() - 1, Math.max(minY, maxY) + 3);
        for (int y = low; y <= high; y++) {
            for (BlockPos p : getShaftColumnFootprint(centerX, centerZ, y)) {
                if (level.getBlockState(p).getBlock() instanceof ShaftRailBaseBlock) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Сканирует всю вертикальную шахту и собирает список этажей снизу вверх (1, 2, 3...).
     * Этажом считается каждый портал лифта, выходящий в эту шахту, а также каждый рельс с датчиком этажа.
     */
    public static List<FloorStop> scanShaftFloors(Level level, double centerX, double centerZ, Direction facing) {
        Map<Integer, BlockPos> byY = new TreeMap<>();
        int minY = level.getMinBuildHeight();
        int maxY = level.getMaxBuildHeight() - ElevatorPortalBlock.HEIGHT;

        for (int y = minY; y <= maxY; y++) {
            BlockPos expectedPortal = getExpectedPortalMasterPos(centerX, centerZ, facing, y);
            BlockState portalState = level.getBlockState(expectedPortal);
            if (portalState.is(ModernElevatorMod.ELEVATOR_PORTAL_BLOCK.get())
                    && portalState.getValue(ElevatorPortalBlock.FACING) == facing
                    && portalState.getValue(ElevatorPortalBlock.PART_X) == 0
                    && portalState.getValue(ElevatorPortalBlock.PART_Y) == 0) {
                byY.put(y, expectedPortal);
                continue;
            }

            for (BlockPos shaftCell : getShaftColumnFootprint(centerX, centerZ, y)) {
                if (level.getBlockState(shaftCell).is(ModernElevatorMod.FLOOR_SENSOR_RAIL_BLOCK.get())) {
                    byY.putIfAbsent(y, null);
                    break;
                }
            }
        }

        List<FloorStop> result = new ArrayList<>(byY.size());
        int num = 1;
        for (Map.Entry<Integer, BlockPos> entry : byY.entrySet()) {
            result.add(new FloorStop(num++, entry.getKey(), entry.getValue()));
        }
        return result;
    }

    public static int resolveNearestFloorNumber(List<FloorStop> floors, double currentY) {
        if (floors.isEmpty()) {
            return 1;
        }
        FloorStop best = floors.get(0);
        double bestDist = Math.abs(currentY - best.floorY());
        for (FloorStop stop : floors) {
            double dist = Math.abs(currentY - stop.floorY());
            if (dist < bestDist) {
                bestDist = dist;
                best = stop;
            }
        }
        return best.floorNumber();
    }

    @Nullable
    public static ElevatorCabinEntity findCabinInShaft(Level level, double centerX, double centerZ) {
        AABB shaftBox = new AABB(
                centerX - 0.9D, level.getMinBuildHeight(), centerZ - 0.9D,
                centerX + 0.9D, level.getMaxBuildHeight(), centerZ + 0.9D
        );
        List<ElevatorCabinEntity> cabins = level.getEntitiesOfClass(ElevatorCabinEntity.class, shaftBox, ElevatorCabinEntity::isAlive);
        return cabins.isEmpty() ? null : cabins.get(0);
    }

    /**
     * Обновляет все порталы и датчики этажей в шахте (номер этажа на табло, стрелку и открытие дверей на текущем этаже).
     */
    public static void syncShaftPortalsAndSensors(
            Level level,
            double centerX,
            double centerZ,
            Direction facing,
            List<FloorStop> floors,
            double cabinY,
            int displayedFloor,
            int moveDir,
            float cabinDoorOpen
    ) {
        for (FloorStop stop : floors) {
            boolean cabinAtStop = Math.abs(cabinY - stop.floorY()) <= 0.08D;
            float hallDoor = cabinAtStop ? cabinDoorOpen : 0.0F;

            if (stop.portalMasterPos() != null) {
                BlockEntity be = level.getBlockEntity(stop.portalMasterPos());
                if (be instanceof ElevatorPortalBlockEntity portalBe) {
                    portalBe.updateFromCabin(displayedFloor, moveDir, hallDoor);
                }
                ElevatorPortalBlock.setPortalPassable(level, stop.portalMasterPos(), facing, hallDoor >= 0.72F);
            }
        }

        // Обновляем подсветку датчиков этажа по высоте кабины
        int cabinBlockY = Mth.floor(cabinY + 0.2D);
        for (int dy = -2; dy <= 2; dy++) {
            int y = cabinBlockY + dy;
            if (y < level.getMinBuildHeight() || y >= level.getMaxBuildHeight()) {
                continue;
            }
            boolean activeHere = (dy == 0 || dy == 1) && Math.abs(cabinY - Math.round(cabinY)) < 0.25D;
            for (BlockPos p : getShaftColumnFootprint(centerX, centerZ, y)) {
                BlockState st = level.getBlockState(p);
                if (st.is(ModernElevatorMod.FLOOR_SENSOR_RAIL_BLOCK.get())
                        && st.getValue(FloorSensorRailBlock.LIT) != activeHere) {
                    level.setBlock(p, st.setValue(FloorSensorRailBlock.LIT, activeHere), 3);
                }
            }
        }
    }
}
