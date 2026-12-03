package dev.stationbuilder;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;
import net.minecraft.core.BlockPos;

class StationPlanTest {
    @Test void rotatesInNinetyDegreeSteps() {
        BlockPos anchor=new BlockPos(100,50,200);
        assertEquals(new BlockPos(102,53,207),StationPlan.rotate(anchor,2,3,7,0));
        assertEquals(new BlockPos(93,53,202),StationPlan.rotate(anchor,2,3,7,1));
        assertEquals(new BlockPos(98,53,193),StationPlan.rotate(anchor,2,3,7,2));
        assertEquals(new BlockPos(107,53,198),StationPlan.rotate(anchor,2,3,7,3));
    }
    @Test void hasExactLengthPlatformHeightAndEmptyTrackLanes() {
        for(int style=0;style<2;style++) for(int rotation=0;rotation<4;rotation++) {
            var p=StationPlan.create(BlockPos.ZERO,rotation,style);
            for(int z=0;z<110;z++) {
                assertEquals(StationPlan.Material.FLOOR,p.get(StationPlan.rotate(BlockPos.ZERO,0,0,z,rotation)));
                for(int x : new int[]{8,9,10,14,15,16}) assertFalse(p.containsKey(StationPlan.rotate(BlockPos.ZERO,x,0,z,rotation)));
            }
            assertTrue(p.containsKey(StationPlan.rotate(BlockPos.ZERO,0,0,109,rotation)));
            assertFalse(p.containsKey(StationPlan.rotate(BlockPos.ZERO,0,0,110,rotation)));
            assertTrue(p.keySet().stream().allMatch(b -> b.getY()>=0 && b.getY()<StationPlan.HEIGHT));
        }
    }
}
