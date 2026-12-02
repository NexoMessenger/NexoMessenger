package dev.stationbuilder;

import static org.junit.jupiter.api.Assertions.*;
import net.minecraft.core.BlockPos;
import org.junit.jupiter.api.Test;

class StructurePlanTest {
    @Test void coloredHousesHaveAccessibleFloorsWindowsAndEmptyLobby() {
        for(int style=2;style<=4;style++) for(int rotation=0;rotation<4;rotation++) {
            var plan=StructurePlan.create(BlockPos.ZERO,rotation,style);
            for(int floor=0;floor<16;floor++) {
                int y=floor*4;
                assertEquals(StructurePlan.Material.LADDER, plan.get(StationPlan.rotate(BlockPos.ZERO,1,y+1,12,rotation)));
                assertEquals(StructurePlan.Material.FRAME, plan.get(StationPlan.rotate(BlockPos.ZERO,0,y+1,12,rotation)));
                assertEquals(StructurePlan.Material.GLASS, plan.get(StationPlan.rotate(BlockPos.ZERO,2,y+1,0,rotation)));
                assertNull(plan.get(StationPlan.rotate(BlockPos.ZERO,14,y+1,15,rotation))); // lobby doorway
                assertNull(plan.get(StationPlan.rotate(BlockPos.ZERO,14,y+1,20,rotation))); // lobby interior
                assertEquals(StructurePlan.Material.WALL, plan.get(StationPlan.rotate(BlockPos.ZERO,14,y+1,24,rotation)));
                assertNull(plan.get(StationPlan.rotate(BlockPos.ZERO,4,y+1,9,rotation))); // apartment entrance
            }
        }
    }
    @Test void terminalPlatformsAre110AndRailsAreAbsent() {
        for(int rot=0;rot<4;rot++) {
            var p=StructurePlan.create(BlockPos.ZERO,rot,StructurePlan.TERMINAL);
            assertEquals(StructurePlan.Material.FLOOR,p.get(StationPlan.rotate(BlockPos.ZERO,10,0,17,rot)));
            assertEquals(StructurePlan.Material.FLOOR,p.get(StationPlan.rotate(BlockPos.ZERO,10,0,126,rot)));
            assertFalse(p.containsKey(StationPlan.rotate(BlockPos.ZERO,10,0,127,rot)));
            for(int z=17;z<=126;z++) assertFalse(p.containsKey(StationPlan.rotate(BlockPos.ZERO,24,0,z,rot)));
        }
    }
}
