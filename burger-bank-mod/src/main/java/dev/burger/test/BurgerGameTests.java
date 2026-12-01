package dev.burger.test;

import com.mojang.authlib.GameProfile;
import dev.burger.BankCard;
import dev.burger.BurgerMod;
import dev.burger.block.DeviceBlock;
import dev.burger.block.OrderBoardEntity;
import dev.burger.data.RestaurantActions;
import dev.burger.data.RestaurantData;
import dev.burger.menu.DeviceMenu;
import net.minecraft.core.BlockPos;
import net.minecraft.gametest.framework.GameTest;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.properties.DoubleBlockHalf;
import net.minecraftforge.common.util.FakePlayerFactory;
import net.minecraftforge.gametest.GameTestHolder;
import net.minecraftforge.gametest.PrefixGameTestTemplate;
import java.util.UUID;

@GameTestHolder(BurgerMod.ID)
@PrefixGameTestTemplate(false)
public final class BurgerGameTests {
    private BurgerGameTests(){}
    private static ServerPlayer player(GameTestHelper h){ServerPlayer p=FakePlayerFactory.get(h.getLevel(),new GameProfile(UUID.randomUUID(),"BurgerTest"));p.getInventory().clearContent();return p;}
    @GameTest(template="test_room") public static void depositAndWithdraw(GameTestHelper h){
        ServerPlayer p=player(h);if(!RestaurantActions.issue(p,h.getLevel()))throw new IllegalStateException("issue failed");
        p.getInventory().items.set(1,new ItemStack(Items.EMERALD,10));
        if(!RestaurantActions.transact(p,h.getLevel(),5,true)||RestaurantData.get(h.getLevel()).balance(p.getUUID())!=5||p.getInventory().items.get(1).getCount()!=5)throw new IllegalStateException("deposit");
        if(!RestaurantActions.transact(p,h.getLevel(),1,false)||RestaurantData.get(h.getLevel()).balance(p.getUUID())!=4||p.getInventory().items.get(1).getCount()!=6)throw new IllegalStateException("withdraw");
        h.succeed();
    }
    @GameTest(template="test_room") public static void preventsForeignAndCopies(GameTestHelper h){
        ServerPlayer a=player(h),b=player(h);RestaurantActions.issue(a,h.getLevel());
        a.getInventory().items.set(1,new ItemStack(Items.EMERALD,5));RestaurantActions.transact(a,h.getLevel(),5,true);
        ItemStack stolen=a.getMainHandItem().copy();b.getInventory().items.set(0,stolen);
        if(RestaurantActions.transact(b,h.getLevel(),1,false)||RestaurantData.get(h.getLevel()).balance(a.getUUID())!=5)throw new IllegalStateException("foreign card usable");
        a.getInventory().items.set(2,stolen.copy());if(!RestaurantActions.transact(a,h.getLevel(),5,false)||RestaurantActions.transact(a,h.getLevel(),1,false))throw new IllegalStateException("copied card duplicated balance");
        h.succeed();
    }
    @GameTest(template="test_room") public static void noMoneyOrSpaceNoCharge(GameTestHelper h){
        ServerPlayer p=player(h);RestaurantActions.issue(p,h.getLevel());p.getInventory().items.set(1,new ItemStack(Items.EMERALD,5));
        if(RestaurantActions.transact(p,h.getLevel(),10,true)||p.getInventory().items.get(1).getCount()!=5)throw new IllegalStateException("deposit charged with insufficient funds");
        if(!RestaurantActions.transact(p,h.getLevel(),5,true))throw new IllegalStateException("deposit failed");
        for(int i=1;i<36;i++)p.getInventory().items.set(i,new ItemStack(Items.COBBLESTONE,64));
        if(RestaurantActions.transact(p,h.getLevel(),1,false)||RestaurantData.get(h.getLevel()).balance(p.getUUID())!=5)throw new IllegalStateException("withdraw charged while inventory full");
        h.succeed();
    }
    @GameTest(template="test_room") public static void menuMustBeNearDevice(GameTestHelper h){
        BlockPos pos=h.absolutePos(new BlockPos(2,1,2));var lower=BurgerMod.ATM.get().defaultBlockState();
        h.getLevel().setBlock(pos,lower,Block.UPDATE_ALL);h.getLevel().setBlock(pos.above(),lower.setValue(DeviceBlock.HALF,DoubleBlockHalf.UPPER),Block.UPDATE_ALL);
        ServerPlayer p=player(h);p.setPos(pos.getX()+.5,pos.getY(),pos.getZ()+1.5);DeviceMenu m=new DeviceMenu(1,p.getInventory(),pos,DeviceBlock.Kind.ATM);
        if(!m.stillValid(p))throw new IllegalStateException("valid machine rejected");
        p.setPos(pos.getX()+30,pos.getY(),pos.getZ());if(m.stillValid(p))throw new IllegalStateException("remote menu allowed");
        h.getLevel().setBlock(pos.above(),Blocks.AIR.defaultBlockState(),Block.UPDATE_ALL);p.setPos(pos.getX()+.5,pos.getY(),pos.getZ()+1.5);
        if(m.stillValid(p))throw new IllegalStateException("broken device accepted");h.succeed();
    }
    @GameTest(template="test_room") public static void kioskBuiltInReader(GameTestHelper h){
        ServerPlayer p=player(h);RestaurantActions.issue(p,h.getLevel());p.getInventory().items.set(1,new ItemStack(Items.EMERALD,5));
        if(!RestaurantActions.transact(p,h.getLevel(),5,true))throw new IllegalStateException("deposit failed");
        BlockPos pos=h.absolutePos(new BlockPos(2,1,2));var s=BurgerMod.KIOSK.get().defaultBlockState();
        h.getLevel().setBlock(pos,s,Block.UPDATE_ALL);h.getLevel().setBlock(pos.above(),s.setValue(DeviceBlock.HALF,DoubleBlockHalf.UPPER),Block.UPDATE_ALL);
        if(!RestaurantActions.select(p,pos,0))throw new IllegalStateException("selection failed");
        var hit=new net.minecraft.world.phys.BlockHitResult(net.minecraft.world.phys.Vec3.atCenterOf(pos),net.minecraft.core.Direction.NORTH,pos,false);
        s.getBlock().use(s,h.getLevel(),pos,p,net.minecraft.world.InteractionHand.MAIN_HAND,hit);
        if(RestaurantData.get(h.getLevel()).balance(p.getUUID())!=1)throw new IllegalStateException("built-in reader did not charge");
        s.getBlock().use(s,h.getLevel(),pos,p,net.minecraft.world.InteractionHand.MAIN_HAND,hit);
        if(RestaurantData.get(h.getLevel()).balance(p.getUUID())!=1)throw new IllegalStateException("built-in reader charged twice");
        h.succeed();
    }
    @GameTest(template="test_room",timeoutTicks=300) public static void menuPaymentAndBoard(GameTestHelper h){
        ServerPlayer p=player(h);RestaurantActions.issue(p,h.getLevel());
        BlockPos kiosk=h.absolutePos(new BlockPos(2,1,2));var state=BurgerMod.KIOSK.get().defaultBlockState();
        h.getLevel().setBlock(kiosk,state,Block.UPDATE_ALL);h.getLevel().setBlock(kiosk.above(),state.setValue(DeviceBlock.HALF,DoubleBlockHalf.UPPER),Block.UPDATE_ALL);
        p.setPos(kiosk.getX()+.5,kiosk.getY(),kiosk.getZ()+1.5);
        if(RestaurantActions.orderAtKiosk(p,kiosk,0))throw new IllegalStateException("allowed without funds");
        p.getInventory().items.set(1,new ItemStack(Items.EMERALD,5));RestaurantActions.transact(p,h.getLevel(),5,true);
        if(RestaurantActions.orderAtKiosk(p,kiosk,99))throw new IllegalStateException("invalid product accepted");
        p.setPos(kiosk.getX()+50,kiosk.getY(),kiosk.getZ());if(RestaurantActions.orderAtKiosk(p,kiosk,0))throw new IllegalStateException("remote payment accepted");
        p.setPos(kiosk.getX()+.5,kiosk.getY(),kiosk.getZ()+1.5);
        if(!RestaurantActions.orderAtKiosk(p,kiosk,0)||RestaurantData.get(h.getLevel()).balance(p.getUUID())!=1)throw new IllegalStateException("direct payment failed");
        var order=RestaurantData.get(h.getLevel()).orders().stream().filter(o->o.owner().equals(p.getUUID())).findFirst().orElseThrow();
        BlockPos boardPos=h.absolutePos(new BlockPos(3,1,2));h.getLevel().setBlock(boardPos,BurgerMod.BOARD.get().defaultBlockState(),Block.UPDATE_ALL);
        h.runAtTickTime(30,()->{
            if(!(h.getLevel().getBlockEntity(boardPos) instanceof OrderBoardEntity board)||!board.cooking().contains("№"+order.number()))throw new IllegalStateException("board missing cooking order");
        });
        h.runAtTickTime(230,()->{
            if(!(h.getLevel().getBlockEntity(boardPos) instanceof OrderBoardEntity board)||!board.ready().contains("№"+order.number()))throw new IllegalStateException("board missing ready order");
            if(!board.getUpdateTag().getString("Ready").contains("№"+order.number()))throw new IllegalStateException("board update missing ready order");
            OrderBoardEntity replica=new OrderBoardEntity(boardPos,board.getBlockState());
            replica.onDataPacket(null,net.minecraft.network.protocol.game.ClientboundBlockEntityDataPacket.create(board));
            if(!replica.ready().contains("№"+order.number()))throw new IllegalStateException("board update packet not applied");
            h.succeed();
        });
    }
    @GameTest(template="test_room",timeoutTicks=300) public static void paidOrderAndPickup(GameTestHelper h){
        ServerPlayer p=player(h);RestaurantActions.issue(p,h.getLevel());p.getInventory().items.set(1,new ItemStack(Items.EMERALD,10));RestaurantActions.transact(p,h.getLevel(),10,true);
        BlockPos kiosk=h.absolutePos(new BlockPos(2,1,2));var s=BurgerMod.KIOSK.get().defaultBlockState();
        h.getLevel().setBlock(kiosk,s,Block.UPDATE_ALL);h.getLevel().setBlock(kiosk.above(),s.setValue(DeviceBlock.HALF,DoubleBlockHalf.UPPER),Block.UPDATE_ALL);
        BlockPos payment=kiosk.east();h.getLevel().setBlock(payment,BurgerMod.PAYMENT.get().defaultBlockState(),Block.UPDATE_ALL);
        if(!RestaurantActions.select(p,kiosk,0)||!RestaurantActions.pay(p,payment))throw new IllegalStateException("order payment failed");
        RestaurantData bank=RestaurantData.get(h.getLevel());if(bank.balance(p.getUUID())!=6||RestaurantActions.pay(p,payment))throw new IllegalStateException("wrong balance or double charge");
        if(RestaurantActions.pickup(p))throw new IllegalStateException("order delivered too early");
        h.runAtTickTime(220,()->{if(!RestaurantActions.pickup(p)||RestaurantActions.pickup(p))throw new IllegalStateException("pickup missing or duplicated");if(!p.getInventory().contains(new ItemStack(BurgerMod.BURGER.get())))throw new IllegalStateException("missing burger");h.succeed();});
    }
}
