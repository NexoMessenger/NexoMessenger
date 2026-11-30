package dev.vending.tests;

import com.mojang.authlib.GameProfile;
import dev.vending.VendingMod;
import dev.vending.block.VendingBlock;
import dev.vending.menu.Shop;
import dev.vending.menu.VendingMenu;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.gametest.framework.GameTest;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.properties.DoubleBlockHalf;
import net.minecraftforge.common.util.FakePlayerFactory;
import net.minecraftforge.gametest.GameTestHolder;
import net.minecraftforge.gametest.PrefixGameTestTemplate;
import java.util.UUID;

@GameTestHolder(VendingMod.ID)
@PrefixGameTestTemplate(false)
public final class VendingGameTests {
    private VendingGameTests() { }
    private static Player player(GameTestHelper helper) {
        Player player = FakePlayerFactory.get(helper.getLevel(), new GameProfile(UUID.randomUUID(), "VendingTest"));
        player.getInventory().clearContent();
        return player;
    }
    @GameTest(template = "test_room") public static void success(GameTestHelper helper) {
        Player p = player(helper); p.getInventory().items.set(0,new ItemStack(Items.EMERALD, 3));
        if (Shop.BERRY.buy(p) != Shop.Result.SUCCESS || !p.getInventory().items.get(0).isEmpty()
                || !p.getInventory().items.get(1).is(VendingMod.BERRY.get())) throw new IllegalStateException("Purchase failed");
        helper.succeed();
    }
    @GameTest(template = "test_room") public static void insufficient(GameTestHelper helper) {
        Player p = player(helper); p.getInventory().items.set(0,new ItemStack(Items.EMERALD, 2));
        if (Shop.BERRY.buy(p) != Shop.Result.NO_MONEY || p.getInventory().items.get(0).getCount() != 2) throw new IllegalStateException("Wrong payment on insufficient funds");
        if (Shop.fromIndex(-1) != null || Shop.fromIndex(500) != null) throw new IllegalStateException("Invalid product accepted");
        helper.succeed();
    }
    @GameTest(template = "test_room") public static void fullInventory(GameTestHelper helper) {
        Player p = player(helper);
        for (int i=0;i<36;i++) p.getInventory().items.set(i, new ItemStack(Items.COBBLESTONE,64));
        p.getInventory().items.set(0,new ItemStack(Items.EMERALD,64));
        if (Shop.BAR.buy(p) != Shop.Result.NO_SPACE || p.getInventory().items.get(0).getCount() != 64) throw new IllegalStateException("Full inventory must not charge");
        helper.succeed();
    }
    @GameTest(template = "test_room") public static void machineValidity(GameTestHelper helper) {
        BlockPos p = helper.absolutePos(new BlockPos(2, 1, 2));
        var state=VendingMod.MACHINE.get().defaultBlockState().setValue(VendingBlock.FACING,Direction.NORTH);
        helper.getLevel().setBlock(p,state,Block.UPDATE_ALL);
        helper.getLevel().setBlock(p.above(),state.setValue(VendingBlock.HALF,DoubleBlockHalf.UPPER),Block.UPDATE_ALL);
        Player player=player(helper); player.setPos(p.getX()+0.5,p.getY(),p.getZ()+1.5);
        VendingMenu menu = new VendingMenu(1,player.getInventory(),p);
        if (!menu.stillValid(player)) throw new IllegalStateException("Valid machine rejected");
        player.setPos(p.getX()+100,p.getY(),p.getZ());
        if (menu.stillValid(player)) throw new IllegalStateException("Remote purchase allowed");
        helper.getLevel().setBlock(p.above(),Blocks.AIR.defaultBlockState(),Block.UPDATE_ALL);
        player.setPos(p.getX()+0.5,p.getY(),p.getZ()+1.5);
        if (menu.stillValid(player)) throw new IllegalStateException("Broken machine accepted");
        helper.succeed();
    }
}
