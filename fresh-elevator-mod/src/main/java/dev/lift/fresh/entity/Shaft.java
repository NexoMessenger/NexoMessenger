package dev.lift.fresh.entity;

import dev.lift.fresh.FreshLift;
import net.minecraft.core.BlockPos;
import net.minecraft.util.Mth;
import net.minecraft.world.level.Level;
import java.util.ArrayList;
import java.util.List;

/** North-facing 2x2 cabin; guide columns at x0-1,z0 and x0+2,z0. */
public final class Shaft {
    private Shaft() { }
    private static boolean rail(Level level, BlockPos p) {
        return level.hasChunkAt(p) && (level.getBlockState(p).is(FreshLift.GUIDE.get()) || level.getBlockState(p).is(FreshLift.FLOOR.get()));
    }
    public static boolean railsAt(Level level, int x0, int z0, int y) {
        if (y < level.getMinBuildHeight() || y >= level.getMaxBuildHeight()) return false;
        return rail(level, new BlockPos(x0 - 1, y, z0)) && rail(level, new BlockPos(x0 - 1, y, z0 + 1))
            && rail(level, new BlockPos(x0 + 2, y, z0)) && rail(level, new BlockPos(x0 + 2, y, z0 + 1));
    }
    public static boolean floorAt(Level level, int x0, int z0, int y) {
        BlockPos left = new BlockPos(x0 - 1, y, z0);
        return level.hasChunkAt(left) && level.getBlockState(left).is(FreshLift.FLOOR.get()) && railsAt(level, x0, z0, y);
    }
    public static boolean continuous(Level level, int x0, int z0, double fromY, int toY) {
        int low = Math.min(Mth.floor(fromY), toY);
        int high = Math.max(Mth.floor(fromY + 2.79), toY + 2);
        for (int y = low; y <= high; y++) if (!railsAt(level, x0, z0, y)) return false;
        return true;
    }
    public static List<Integer> floors(Level level, int x0, int z0) {
        List<Integer> floors = new ArrayList<>();
        for (int y = level.getMinBuildHeight(); y < level.getMaxBuildHeight() - 2; y++) {
            if (floorAt(level, x0, z0, y)) floors.add(y);
            if (floors.size() == 64) break;
        }
        return floors;
    }
}
