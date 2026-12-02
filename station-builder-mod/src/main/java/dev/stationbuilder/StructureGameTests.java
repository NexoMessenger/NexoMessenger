package dev.stationbuilder;

import net.minecraft.core.BlockPos;
import net.minecraft.gametest.framework.GameTest;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.world.level.block.Blocks;
import net.minecraftforge.gametest.GameTestHolder;
import net.minecraftforge.gametest.PrefixGameTestTemplate;

@GameTestHolder(StationBuilder.ID)
@PrefixGameTestTemplate(false)
public final class StructureGameTests {
    @GameTest(template="test_room",timeoutTicks=200)
    public static void coloredHouseBlocksSurvive(GameTestHelper h) {
        var level=h.getLevel();
        BlockPos anchor=h.absolutePos(new BlockPos(2,2,2));
        var plan=StructurePlan.create(anchor,0,StructurePlan.GREEN);
        // GameTest's tiny template is only an origin; load all chunks occupied by the actual building.
        for(BlockPos p : plan.keySet()) level.getChunkAt(p);
        for(var e : plan.entrySet()) level.setBlock(e.getKey(),StructurePlan.state(e.getValue(),StructurePlan.GREEN,0),3);
        h.runAtTickTime(10,()->{
            for(int floor=0;floor<16;floor++) {
                if(!level.getBlockState(anchor.offset(1,floor*4+1,12)).is(Blocks.LADDER))
                    throw new IllegalStateException("Ladder missing at floor " + floor);
                if(!level.getBlockState(anchor.offset(2,floor*4+1,0)).is(Blocks.BLACK_STAINED_GLASS))
                    throw new IllegalStateException("Window missing at floor " + floor);
                if(!level.getBlockState(anchor.offset(14,floor*4+1,15)).isAir())
                    throw new IllegalStateException("Lobby entrance blocked at floor " + floor);
            }
            h.succeed();
        });
    }
}
