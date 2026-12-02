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
        // The GameTest world can contain terrain outside the tiny test template. Prepare a
        // clean disposable site; the real builder does not clear or destroy user blocks.
        for(int x=0;x<29;x++) for(int z=0;z<25;z++) for(int y=0;y<=64;y++) {
            BlockPos p=anchor.offset(x,y,z);
            if(!level.getBlockState(p).isAir()) level.setBlock(p,Blocks.AIR.defaultBlockState(),3);
        }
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
