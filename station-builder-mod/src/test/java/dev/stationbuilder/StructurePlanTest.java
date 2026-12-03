package dev.stationbuilder;

import static org.junit.jupiter.api.Assertions.*;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import org.junit.jupiter.api.Test;

class StructurePlanTest {
    @Test void designedTowerRotatesStatesAndPreservesRooms() {
        for(int rotation=0;rotation<4;rotation++) {
            var p=StructurePlan.blocks(BlockPos.ZERO,rotation,StructurePlan.GREEN);
            assertEquals(32796,p.size());
            assertTrue(p.get(StationPlan.rotate(BlockPos.ZERO,2,1,0,rotation)).is(Blocks.BLACK_STAINED_GLASS));
            var door=p.get(StationPlan.rotate(BlockPos.ZERO,5,5,11,rotation));
            assertTrue(door.is(Blocks.OAK_DOOR));
            Direction d=Direction.NORTH;
            for(int i=0;i<rotation;i++) d=d.getClockWise();
            assertEquals(d,door.getValue(BlockStateProperties.HORIZONTAL_FACING));
            assertTrue(p.get(StationPlan.rotate(BlockPos.ZERO,3,5,7,rotation)).is(Blocks.WHITE_BED));
            assertFalse(p.containsKey(StationPlan.rotate(BlockPos.ZERO,10,5,25,rotation))); // empty lift shaft
        }
    }
    @Test void terminalAndOtherPrototypesRetainFootprints() {
        for(int rot=0;rot<4;rot++) {
            var p=StructurePlan.blocks(BlockPos.ZERO,rot,StructurePlan.TERMINAL);
            assertEquals(33853,p.size());
            for(int z=31;z<141;z++) {
                assertNotNull(p.get(StationPlan.rotate(BlockPos.ZERO,11,0,z,rot)));
                assertFalse(p.containsKey(StationPlan.rotate(BlockPos.ZERO,24,0,z,rot)));
            }
            assertFalse(p.containsKey(StationPlan.rotate(BlockPos.ZERO,11,0,141,rot)));
            assertFalse(p.values().stream().anyMatch(v->v.is(Blocks.RAIL)));
        }
        assertEquals(36821,StructurePlan.blocks(BlockPos.ZERO,0,StructurePlan.MALL).size());
        assertEquals(17240,StructurePlan.blocks(BlockPos.ZERO,0,StructurePlan.FACTORY).size());
    }
}
