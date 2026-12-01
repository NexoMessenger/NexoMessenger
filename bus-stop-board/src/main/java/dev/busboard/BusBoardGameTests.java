package dev.busboard;

import net.minecraft.core.BlockPos;
import net.minecraft.gametest.framework.GameTest;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.network.protocol.game.ClientboundBlockEntityDataPacket;
import net.minecraft.world.level.block.Block;
import net.minecraftforge.gametest.GameTestHolder;
import net.minecraftforge.gametest.PrefixGameTestTemplate;
import java.util.List;

@GameTestHolder(BusBoardMod.ID)
@PrefixGameTestTemplate(false)
public final class BusBoardGameTests {
    private BusBoardGameTests() { }
    @GameTest(template="test_room") public static void snapshotSynchronizes(GameTestHelper h) {
        BlockPos pos=h.absolutePos(new BlockPos(2,1,2));
        h.getLevel().setBlock(pos,BusBoardMod.BOARD.get().defaultBlockState(),Block.UPDATE_ALL);
        var board=(BusBoardEntity)h.getLevel().getBlockEntity(pos);
        var expected=new BoardSnapshot("",List.of(new BoardSnapshot.Row("12","ВОКЗАЛ","5 МИН")));
        board.updateSnapshot(expected);
        var clientCopy=new BusBoardEntity(pos,board.getBlockState());
        clientCopy.onDataPacket(null,ClientboundBlockEntityDataPacket.create(board));
        if (!clientCopy.snapshot().equals(expected)) throw new IllegalStateException("snapshot packet mismatch");
        var loaded=new BusBoardEntity(pos,board.getBlockState());
        if (!loaded.snapshot().rows().isEmpty()) throw new IllegalStateException("new board contains stale rows");
        h.succeed();
    }
    @GameTest(template="test_room",timeoutTicks=100) public static void noMtrClearsStaleData(GameTestHelper h) {
        BlockPos pos=h.absolutePos(new BlockPos(2,1,2));
        h.getLevel().setBlock(pos,BusBoardMod.BOARD.get().defaultBlockState(),Block.UPDATE_ALL);
        var board=(BusBoardEntity)h.getLevel().getBlockEntity(pos);
        board.updateSnapshot(new BoardSnapshot("",List.of(new BoardSnapshot.Row("12","ВОКЗАЛ","5 МИН"))));
        h.runAtTickTime(30,()->{
            if (!board.snapshot().rows().isEmpty() || !board.snapshot().status().equals("НЕТ ДАННЫХ MTR"))
                throw new IllegalStateException("missing MTR must clear stale arrivals");
            h.succeed();
        });
    }
}
