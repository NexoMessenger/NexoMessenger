package dev.stationbuilder;

import java.util.LinkedHashMap;
import java.util.Map;
import net.minecraft.core.BlockPos;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;

/** Deterministic footprint. The anchor is the lower track level at the near left corner. */
public final class StationPlan {
    public static final int LENGTH=110, WIDTH=25, HEIGHT=12;
    public enum Material { FLOOR, WALL, ACCENT, ROOF, LIGHT, DETAIL }
    public static BlockPos rotate(BlockPos anchor, int x, int y, int z, int rotation) {
        return switch (rotation & 3) {
            case 1 -> anchor.offset(-z,y,x);
            case 2 -> anchor.offset(-x,y,-z);
            case 3 -> anchor.offset(z,y,-x);
            default -> anchor.offset(x,y,z);
        };
    }
    public static Map<BlockPos,Material> create(BlockPos anchor, int rotation, int style) {
        Map<BlockPos,Material> blocks=new LinkedHashMap<>();
        for (int z=0; z<LENGTH; z++) {
            for (int x=0; x<WIDTH; x++) {
                // Empty 3-block-wide corridors: tracks are added separately by the player.
                if ((x<8 || (x>=11 && x<=13) || x>=17)) put(blocks,anchor,rotation,x,0,z,Material.FLOOR);
                if (x==0 || x==24) for(int y=1;y<=7;y++) put(blocks,anchor,rotation,x,y,z,Material.WALL);
                int roofY= x<3 || x>21 ? 8 : x<7 || x>17 ? 9 : x<10 || x>14 ? 10 : 11;
                put(blocks,anchor,rotation,x,roofY,z,(z%10==0 ? Material.ACCENT : Material.ROOF));
            }
            if (z%10==2) {
                for(int x : new int[]{7,17}) {
                    for(int y=1;y<=7;y++) put(blocks,anchor,rotation,x,y,z,Material.WALL);
                    put(blocks,anchor,rotation,x,8,z,Material.ACCENT);
                }
                for(int y=8;y<=10;y++) put(blocks,anchor,rotation,12,y,z, y==8 ? Material.LIGHT : Material.DETAIL);
            }
            if (style==1 && z%8==4) {
                for(int x : new int[]{1,23}) for(int y=3;y<=5;y++) put(blocks,anchor,rotation,x,y,z,Material.LIGHT);
            }
        }
        return blocks;
    }
    private static void put(Map<BlockPos,Material> m, BlockPos a,int r,int x,int y,int z,Material mat) { m.put(rotate(a,x,y,z,r),mat); }
    public static BlockState state(Material m, int style) {
        if (style == 0) return switch(m) {
            case FLOOR -> Blocks.POLISHED_ANDESITE.defaultBlockState();
            case WALL -> Blocks.SMOOTH_SANDSTONE.defaultBlockState();
            case ACCENT -> Blocks.QUARTZ_BLOCK.defaultBlockState();
            case ROOF -> Blocks.YELLOW_CONCRETE.defaultBlockState();
            case LIGHT -> Blocks.GLOWSTONE.defaultBlockState();
            case DETAIL -> Blocks.GOLD_BLOCK.defaultBlockState();
        };
        return switch(m) {
            case FLOOR -> Blocks.SMOOTH_STONE.defaultBlockState();
            case WALL -> Blocks.WHITE_CONCRETE.defaultBlockState();
            case ACCENT -> Blocks.LIGHT_BLUE_CONCRETE.defaultBlockState();
            case ROOF -> Blocks.LIGHT_GRAY_CONCRETE.defaultBlockState();
            case LIGHT -> Blocks.SEA_LANTERN.defaultBlockState();
            case DETAIL -> Blocks.IRON_BLOCK.defaultBlockState();
        };
    }
}
