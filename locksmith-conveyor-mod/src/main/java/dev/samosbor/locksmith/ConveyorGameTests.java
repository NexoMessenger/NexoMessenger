package dev.samosbor.locksmith;

import dev.samosbor.locksmith.block.ConveyorBlock;
import dev.samosbor.locksmith.blockentity.ConveyorBlockEntity;
import dev.samosbor.locksmith.registry.ModBlocks;
import dev.samosbor.locksmith.order.TerminalChatService;
import dev.samosbor.locksmith.order.LocksmithSavedData;
import net.minecraftforge.common.util.FakePlayerFactory;
import com.mojang.authlib.GameProfile;
import java.util.Random;
import java.util.UUID;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.gametest.framework.GameTest;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.world.Container;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.block.Blocks;
import net.minecraftforge.gametest.GameTestHolder;
import net.minecraftforge.gametest.PrefixGameTestTemplate;

@GameTestHolder(SamosborLocksmithMod.MODID)
@PrefixGameTestTemplate(false)
public final class ConveyorGameTests {
    private static BlockPos pos(GameTestHelper h,int x) { return h.absolutePos(new BlockPos(1+x,2,1)); }
    private static void prepare(GameTestHelper h) {
        var level=h.getLevel();
        for (int x=0;x<5;x++) level.getChunkAt(pos(h,x));
        for (int x=0;x<4;x++) level.setBlock(pos(h,x),Blocks.AIR.defaultBlockState(),3);
        level.setBlock(pos(h,0),ModBlocks.INTAKE.get().defaultBlockState().setValue(ConveyorBlock.FACING,Direction.EAST),3);
        level.setBlock(pos(h,1),ModBlocks.CONVEYOR.get().defaultBlockState().setValue(ConveyorBlock.FACING,Direction.EAST),3);
        level.setBlock(pos(h,2),ModBlocks.CONVEYOR.get().defaultBlockState().setValue(ConveyorBlock.FACING,Direction.EAST),3);
        level.setBlock(pos(h,3),Blocks.CHEST.defaultBlockState(),3);
    }
    private static ConveyorBlockEntity belt(GameTestHelper h,int x) { return (ConveyorBlockEntity)h.getLevel().getBlockEntity(pos(h,x)); }
    private static Container chest(GameTestHelper h) { return (Container)h.getLevel().getBlockEntity(pos(h,3)); }
    @GameTest(template="test_room",timeoutTicks=160)
    public static void arrivesWithTags(GameTestHelper h) {
        prepare(h); ItemStack stack=new ItemStack(Items.DIAMOND); stack.getOrCreateTag().putString("ticket","order-17");
        if (!belt(h,0).accept(stack)) throw new IllegalStateException("Could not enqueue");
        h.runAtTickTime(100,()->{
            ItemStack actual=chest(h).getItem(0);
            if (!actual.is(Items.DIAMOND) || actual.getCount()!=1 || !"order-17".equals(actual.getOrCreateTag().getString("ticket"))) throw new IllegalStateException("Item or tag lost");
            for(int i=0;i<3;i++) if(!belt(h,i).isEmpty()) throw new IllegalStateException("Item duplicated");
            h.succeed();
        });
    }
    @GameTest(template="test_room",timeoutTicks=220)
    public static void fullChestStopsAndResumes(GameTestHelper h) {
        prepare(h);
        for(int i=0;i<chest(h).getContainerSize();i++) chest(h).setItem(i,new ItemStack(Items.IRON_INGOT,64));
        if (!belt(h,0).accept(new ItemStack(Items.DIAMOND))) throw new IllegalStateException("Could not enqueue");
        h.runAtTickTime(100,()-> {
            if (belt(h,2).isEmpty() || !belt(h,2).getPayload().is(Items.DIAMOND)) throw new IllegalStateException("Blocked payload lost");
            chest(h).setItem(0,ItemStack.EMPTY);
        });
        h.runAtTickTime(130,()-> {
            if (!chest(h).getItem(0).is(Items.DIAMOND) || !belt(h,2).isEmpty()) throw new IllegalStateException("Did not resume");
            h.succeed();
        });
    }
    @GameTest(template="test_room",timeoutTicks=100)
    public static void savedPayloadRoundTrips(GameTestHelper h) {
        prepare(h); ItemStack item=new ItemStack(Items.DIAMOND); item.getOrCreateTag().putInt("ticket",42);
        if (!belt(h,0).accept(item)) throw new IllegalStateException("Could not enqueue");
        var saved=belt(h,0).saveWithoutMetadata();
        var restored=new ConveyorBlockEntity(pos(h,0),h.getLevel().getBlockState(pos(h,0))); restored.load(saved);
        if (!restored.getPayload().is(Items.DIAMOND) || restored.getPayload().getOrCreateTag().getInt("ticket")!=42) throw new IllegalStateException("Persistence lost payload");
        if (belt(h,0).accept(new ItemStack(Items.EMERALD))) throw new IllegalStateException("Occupied belt accepted second payload");
        h.succeed();
    }
    @GameTest(template="test_room",timeoutTicks=120)
    public static void wrongWayDoesNotConsume(GameTestHelper h) {
        prepare(h); h.getLevel().setBlock(pos(h,1),ModBlocks.CONVEYOR.get().defaultBlockState().setValue(ConveyorBlock.FACING,Direction.WEST),3);
        if (!belt(h,0).accept(new ItemStack(Items.DIAMOND))) throw new IllegalStateException("Could not enqueue");
        h.runAtTickTime(70,()->{ if (belt(h,0).isEmpty() || !belt(h,1).isEmpty()) throw new IllegalStateException("Wrong-way belt accepted payload"); h.succeed(); });
    }
    @GameTest(template="test_room",timeoutTicks=160)
    public static void terminalCommandSubmitsExactlyOnce(GameTestHelper h) {
        prepare(h);
        var level=h.getLevel();
        BlockPos terminalPos=pos(h,0).relative(Direction.NORTH);
        level.setBlock(terminalPos,ModBlocks.TERMINAL.get().defaultBlockState(),3);
        var player=FakePlayerFactory.get(level,new GameProfile(UUID.randomUUID(),"ConveyorTest"));
        player.setPos(terminalPos.getX()+.5,terminalPos.getY(),terminalPos.getZ()+.5);
        var saved=LocksmithSavedData.get(level.getServer());
        var state=saved.getOrCreatePlayer(player.getUUID());
        var order=state.ensureAndGetOffers(new Random(44)).get(0);
        long ticket=saved.issueNextTicketId();
        if (!state.takeOrder(order,ticket,new Random(44))) throw new IllegalStateException("Failed to create order");
        player.getInventory().setItem(0,order.createCraftedStack(ticket));
        TerminalChatService.bindTerminal(player,terminalPos);
        // The same server command executed by the clickable chat button.
        level.getServer().getCommands().performPrefixedCommand(player.createCommandSourceStack(),"locksmith_terminal submit");
        if (state.hasActiveOrder() || belt(h,0).isEmpty()) throw new IllegalStateException("Terminal did not queue order");
        if (!order.matchesTicketStack(belt(h,0).getPayload(),ticket)) throw new IllegalStateException("Ticket data lost");
        if (!player.getInventory().contains(new ItemStack(Items.EMERALD))) throw new IllegalStateException("Reward missing");
        level.getServer().getCommands().performPrefixedCommand(player.createCommandSourceStack(),"locksmith_terminal submit");
        if (state.getCompletedCount()!=1 || belt(h,0).getPayload().getCount()!=1) throw new IllegalStateException("Double submit");
        h.runAtTickTime(100,()->{
            if (!order.matchesTicketStack(chest(h).getItem(0),ticket)) throw new IllegalStateException("Submitted order did not reach storage");
            h.succeed();
        });
    }

}
