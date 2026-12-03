package dev.stationbuilder;

import java.util.LinkedHashMap;
import java.util.Map;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;

/** Server and client share this deterministic plan. 0-1 are the original metro stations. */
public final class StructurePlan {
    public static final int GREEN=2, BLUE=3, YELLOW=4, LARGE=5, TERMINAL=6, MALL=7, FACTORY=8, AIRPORT=9;
    public enum Material { STATION_FLOOR, STATION_WALL, STATION_ACCENT, STATION_ROOF, STATION_LIGHT, STATION_DETAIL,
        FLOOR, WALL, FRAME, GLASS, ACCENT, LIGHT, LOBBY_FLOOR, LADDER, ROOF, TERMINAL_WALL, TERMINAL_ROOF }
    public static Map<BlockPos,Material> create(BlockPos anchor,int rotation,int style) {
        Map<BlockPos,Material> out=new LinkedHashMap<>();
        if (style<=1) {
            StationPlan.create(anchor,rotation,style).forEach((p,m)->out.put(p,Material.valueOf("STATION_"+m.name())));
        } else if(style<=LARGE) house(out,anchor,rotation,style);
        else if(style==TERMINAL) terminal(out,anchor,rotation);
        else throw new IllegalArgumentException("Unknown structure");
        return out;
    }
    /** Final block states used for both ghost and server placement. */
    public static Map<BlockPos,BlockState> blocks(BlockPos anchor,int rotation,int style) {
        if(BlueprintPlan.supports(style)) return BlueprintPlan.create(anchor,rotation,style);
        Map<BlockPos,BlockState> result=new LinkedHashMap<>();
        create(anchor,rotation,style).forEach((p,m)->result.put(p,state(m,style,rotation)));
        return result;
    }
    private static void put(Map<BlockPos,Material> out,BlockPos a,int r,int x,int y,int z,Material m) {
        out.put(StationPlan.rotate(a,x,y,z,r),m);
    }
    private static void house(Map<BlockPos,Material> out,BlockPos a,int r,int style) {
        boolean colored=style!=LARGE;
        int w=colored ? 29 : 43, d=25, levels=colored ? 16 : 18, mid=w/2;
        // Floors are four blocks apart. An exterior-wall ladder is the only vertical route for now.
        for(int f=0;f<levels;f++) {
            int y=f*4;
            for(int x=0;x<w;x++) for(int z=0;z<d;z++) {
                if (!(x==1 && z==12)) put(out,a,r,x,y,z,
                    colored && x>mid-4 && x<mid+4 && z>=16 && z<=22 ? Material.LOBBY_FLOOR : Material.FLOOR);
            }
            for(int dy=1;dy<=3;dy++) {
                int py=y+dy;
                for(int x=0;x<w;x++) for(int z=0;z<d;z++) {
                    boolean exterior=x==0 || x==w-1 || z==0 || z==d-1;
                    if(!exterior) continue;
                    // Pale structural ribs around large dark-glass bays.
                    Material material=(dy==3 || ((z==0 || z==d-1) ? x%5==0 : z%5==0)) ? Material.FRAME : Material.GLASS;
                    if(x==0 && z==12) material=Material.FRAME; // solid ladder backing
                    if(colored && z==0 && x>=mid+3 && x<=mid+5 && f%4!=2) material=Material.ACCENT;
                    // Main entrance is open at ground level.
                    if(f==0 && z==0 && x>=mid-1 && x<=mid+1 && dy<=2) continue;
                    // Blank wall for future elevator installations in the separate lobby.
                    if(colored && z==d-1 && x>=mid-3 && x<=mid+3) material=Material.WALL;
                    put(out,a,r,x,py,z,material);
                }
                for(int x=1;x<w-1;x++) for(int z=1;z<d-1;z++) {
                    boolean wall=false;
                    // Common hallway between apartments; open doorways in partition walls.
                    if(z==9 || z==15) {
                        wall=true;
                        if((x>=4 && x<=5) || (x>=w-6 && x<=w-5) || (colored && z==15 && x>=mid-1 && x<=mid+1) || (f==0 && z==9 && x>=mid-1 && x<=mid+1))
                            if(dy<=2) wall=false;
                    }
                    if(z<9 && x==mid && f!=0) wall=true;
                    if(z>15 && (colored ? (x==mid-4 || x==mid+4) : x==mid)) wall=true;
                    // Each apartment has an additional room divider and an open passage.
                    if((z==4 || z==20) && (x<mid-4 || x>mid+4) && x%8!=3) wall=true;
                    if(wall) put(out,a,r,x,py,z,Material.WALL);
                }
            }
            if(colored) {
                for(int x=mid-3;x<=mid+3;x+=2) for(int z=17;z<=21;z+=2)
                    put(out,a,r,x,y+3,z,Material.LIGHT);
            }
            // Simple corridor lights, leaving sufficient two-block headroom.
            for(int x=5;x<w-1;x+=8) put(out,a,r,x,y+3,12,Material.LIGHT);
        }
        int top=levels*4;
        for(int x=0;x<w;x++) for(int z=0;z<d;z++) put(out,a,r,x,top,z,Material.ROOF);
        // Add after walls so support exists before ladder placement. The hole remains open on each floor.
        for(int y=1;y<top;y++) put(out,a,r,1,y,12,Material.LADDER);
    }
    private static void terminal(Map<BlockPos,Material> out,BlockPos a,int r) {
        int w=85, depth=17;
        for(int x=0;x<w;x++) for(int z=0;z<depth;z++) put(out,a,r,x,0,z,Material.FLOOR);
        for(int y=1;y<=12;y++) for(int x=0;x<w;x++) for(int z=0;z<depth;z++) {
            if(x!=0 && x!=w-1 && z!=0 && z!=depth-1) continue;
            boolean opening=(z==0 || z==depth-1) && y<=5 && ((x>=19&&x<=23)||(x>=40&&x<=44)||(x>=61&&x<=65));
            if(opening) continue;
            Material mat=(z==0 && y>=2 && y<=8 && x%9>=3 && x%9<=5) ? Material.GLASS : Material.TERMINAL_WALL;
            put(out,a,r,x,y,z,mat);
        }
        // The main roof steps upward towards its centre; no rail or overhead equipment.
        for(int x=0;x<w;x++) for(int z=0;z<depth;z++) {
            int roof= x>=24 && x<=60 ? 16 : 13;
            for(int y=13;y<=roof;y++) if(y==roof || z==0 || z==depth-1) put(out,a,r,x,y,z,Material.TERMINAL_ROOF);
        }
        // 110-block platforms behind the building, one block above empty track corridors.
        for(int z=depth;z<depth+110;z++) for(int x=0;x<w;x++) {
            if((x>=6&&x<=17)||(x>=31&&x<=42)||(x>=56&&x<=67)) put(out,a,r,x,0,z,Material.FLOOR);
        }
        for(int z=22;z<depth+110;z+=12) for(int x : new int[]{11,36,61}) put(out,a,r,x,1,z,Material.LIGHT);
    }
    public static BlockState state(Material mat,int style,int rotation) {
        if(mat.name().startsWith("STATION_")) return StationPlan.state(StationPlan.Material.valueOf(mat.name().substring(8)),style);
        return switch(mat) {
            case FLOOR -> Blocks.SMOOTH_STONE.defaultBlockState();
            case WALL, FRAME -> Blocks.WHITE_CONCRETE.defaultBlockState();
            case GLASS -> Blocks.BLACK_STAINED_GLASS.defaultBlockState();
            case ACCENT -> (style==GREEN ? Blocks.LIME_CONCRETE : style==BLUE ? Blocks.BLUE_CONCRETE : Blocks.YELLOW_CONCRETE).defaultBlockState();
            case LIGHT -> Blocks.SEA_LANTERN.defaultBlockState();
            case LOBBY_FLOOR -> Blocks.GRAY_CONCRETE.defaultBlockState();
            case LADDER -> {
                Direction facing=Direction.EAST;
                for(int i=0;i<rotation;i++) facing=facing.getClockWise();
                yield Blocks.LADDER.defaultBlockState().setValue(BlockStateProperties.HORIZONTAL_FACING,facing);
            }
            case ROOF -> Blocks.LIGHT_GRAY_CONCRETE.defaultBlockState();
            case TERMINAL_WALL -> Blocks.SMOOTH_SANDSTONE.defaultBlockState();
            case TERMINAL_ROOF -> Blocks.BROWN_CONCRETE.defaultBlockState();
            default -> throw new IllegalStateException("Unexpected material " + mat);
        };
    }
}
