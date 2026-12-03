package dev.airportbaggage;

import com.mojang.authlib.GameProfile;
import java.util.UUID;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.gametest.framework.GameTest;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.world.Container;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.GameType;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.common.util.FakePlayerFactory;
import net.minecraftforge.gametest.GameTestHolder;
import net.minecraftforge.gametest.PrefixGameTestTemplate;

@GameTestHolder(AirportBaggage.ID)
@PrefixGameTestTemplate(false)
public final class BaggageGameTests {
    private static BlockPos p(GameTestHelper h,int x,int y,int z) { return h.absolutePos(new BlockPos(x,y,z)); }
    private static BaggageEntity put(GameTestHelper h,int x,int y,int z,net.minecraft.world.level.block.Block b,Direction d) {
        BlockPos pos=p(h,x,y,z);h.getLevel().setBlock(pos,b.defaultBlockState().setValue(BaggageBelt.FACING,d),3);
        return (BaggageEntity)h.getLevel().getBlockEntity(pos);
    }
    private static ItemStack bag(String id) { ItemStack s=new ItemStack(AirportBaggage.SUITCASE.get());s.getOrCreateTag().putString("ticket",id);return s; }
    private static Container chest(GameTestHelper h,int x,int y,int z) {
        BlockPos pos=p(h,x,y,z); h.getLevel().setBlock(pos,Blocks.CHEST.defaultBlockState(),3);
        return (Container)h.getLevel().getBlockEntity(pos);
    }
    @GameTest(template="test_room",timeoutTicks=160)
    public static void playerLoadsAndBagArrives(GameTestHelper h) {
        var start=put(h,1,2,2,AirportBaggage.BELT.get(),Direction.EAST);
        put(h,2,2,2,AirportBaggage.CURTAIN.get(),Direction.EAST);
        var end=put(h,3,2,2,AirportBaggage.BELT.get(),Direction.EAST);
        var inventory=chest(h,4,2,2);var player=FakePlayerFactory.get(h.getLevel(),new GameProfile(UUID.randomUUID(),"BaggageTest"));
        player.setGameMode(GameType.CREATIVE);player.getInventory().selected=0;player.getInventory().setItem(0,bag("A1"));
        var pos=p(h,1,2,2);var hit=new BlockHitResult(Vec3.atCenterOf(pos),Direction.UP,pos,false);
        h.getLevel().getBlockState(pos).use(h.getLevel(),player,InteractionHand.MAIN_HAND,hit);
        if(!player.getMainHandItem().isEmpty() || start.isEmpty()) throw new IllegalStateException("Player did not load a suitcase exactly once");
        h.runAtTickTime(90,()->{
            var item=inventory.getItem(0);
            if(!item.is(AirportBaggage.SUITCASE.get()) || !"A1".equals(item.getOrCreateTag().getString("ticket")) || !end.isEmpty()) throw new IllegalStateException("Suitcase or tag lost");
            h.succeed();
        });
    }
    @GameTest(template="test_room",timeoutTicks=200)
    public static void mergerKeepsBothItems(GameTestHelper h) {
        var main=put(h,1,2,3,AirportBaggage.BELT.get(),Direction.EAST);
        var branch=put(h,2,2,2,AirportBaggage.BELT.get(),Direction.SOUTH);
        put(h,2,2,3,AirportBaggage.BELT.get(),Direction.EAST);
        var storage=chest(h,3,2,3);
        if(!main.accept(bag("main")) || !branch.accept(bag("branch"))) throw new IllegalStateException("Cannot enqueue");
        h.runAtTickTime(140,()->{
            java.util.Set<String> ids=new java.util.HashSet<>();
            int count=0;
            for(int i=0;i<storage.getContainerSize();i++) {
                ItemStack s=storage.getItem(i);
                if(!s.isEmpty()) {count+=s.getCount();ids.add(s.getOrCreateTag().getString("ticket"));}
            }
            if(count!=2 || !ids.equals(java.util.Set.of("main","branch"))) throw new IllegalStateException("Merge duplicated or lost a bag: "+ids);
            h.succeed();
        });
    }
    @GameTest(template="test_room",timeoutTicks=160)
    public static void slopeReachesLowerStorage(GameTestHelper h) {
        var start=put(h,1,3,4,AirportBaggage.SLOPE.get(),Direction.EAST);
        put(h,2,2,4,AirportBaggage.BELT.get(),Direction.EAST);
        var storage=chest(h,3,2,4);
        if(!start.accept(bag("down"))) throw new IllegalStateException("Cannot enqueue");
        h.runAtTickTime(80,()->{if(!"down".equals(storage.getItem(0).getOrCreateTag().getString("ticket"))) throw new IllegalStateException("Downward transfer failed");h.succeed();});
    }
    @GameTest(template="test_room",timeoutTicks=220)
    public static void blockedStorageStopsWithoutLoss(GameTestHelper h) {
        var start=put(h,1,2,4,AirportBaggage.BELT.get(),Direction.EAST);
        var storage=chest(h,2,2,4);
        for(int i=0;i<storage.getContainerSize();i++)storage.setItem(i,new ItemStack(Items.COBBLESTONE,64));
        if(!start.accept(bag("held"))) throw new IllegalStateException("Cannot enqueue");
        h.runAtTickTime(60,()->{if(start.isEmpty()) throw new IllegalStateException("Bag lost when full");storage.setItem(0,ItemStack.EMPTY);});
        h.runAtTickTime(100,()->{if(!start.isEmpty() || !"held".equals(storage.getItem(0).getOrCreateTag().getString("ticket"))) throw new IllegalStateException("Bag failed to resume");h.succeed();});
    }
    @GameTest(template="test_room",timeoutTicks=100)
    public static void persistenceAndRotation(GameTestHelper h) {
        var start=put(h,1,2,2,AirportBaggage.BELT.get(),Direction.EAST);
        if(!start.accept(bag("persist")) || start.accept(bag("duplicate"))) throw new IllegalStateException("Occupied belt accepted a second item");
        var restored=new BaggageEntity(p(h,1,2,2),h.getLevel().getBlockState(p(h,1,2,2)));restored.load(start.saveWithoutMetadata());
        if(!"persist".equals(restored.getPayload().getOrCreateTag().getString("ticket"))) throw new IllegalStateException("NBT lost");
        if(AirportBaggage.BELT.get().defaultBlockState().setValue(BaggageBelt.FACING,Direction.NORTH).rotate(Rotation.CLOCKWISE_90).getValue(BaggageBelt.FACING)!=Direction.EAST) throw new IllegalStateException("Rotation failed");
        h.succeed();
    }
    @GameTest(template="test_room",timeoutTicks=240)
    public static void arrivalCarouselCirculatesAndPlayerRetrieves(GameTestHelper h) {
        var a=put(h,1,2,1,AirportBaggage.BELT.get(),Direction.EAST);
        var b=put(h,2,2,1,AirportBaggage.BELT.get(),Direction.SOUTH);
        var c=put(h,2,2,2,AirportBaggage.BELT.get(),Direction.WEST);
        var d=put(h,1,2,2,AirportBaggage.BELT.get(),Direction.NORTH);
        if(!a.accept(bag("arrival"))) throw new IllegalStateException("Could not place arriving bag");
        h.runAtTickTime(160,()->{
            BaggageEntity occupied=null;int count=0;
            for(var belt:new BaggageEntity[]{a,b,c,d}) if(!belt.isEmpty()) {count++;occupied=belt;}
            if(count!=1) throw new IllegalStateException("Carousel lost or duplicated bag: "+count);
            var player=FakePlayerFactory.get(h.getLevel(),new GameProfile(UUID.randomUUID(),"ArrivalTest"));
            player.setGameMode(GameType.CREATIVE);player.getInventory().clearContent();player.getInventory().selected=0;
            var pos=occupied.getBlockPos();var hit=new BlockHitResult(Vec3.atCenterOf(pos),Direction.UP,pos,false);
            h.getLevel().getBlockState(pos).use(h.getLevel(),player,InteractionHand.MAIN_HAND,hit);
            if(!occupied.isEmpty() || !"arrival".equals(player.getInventory().getItem(0).getOrCreateTag().getString("ticket"))) throw new IllegalStateException("Could not retrieve arrival bag");
            h.succeed();
        });
    }

}
