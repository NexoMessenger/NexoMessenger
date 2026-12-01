package dev.lift.fresh.entity;

import dev.lift.fresh.FreshLift;
import dev.lift.fresh.block.CallPanelEntity;
import dev.lift.fresh.block.LandingDoorBlock;
import net.minecraft.core.BlockPos;
import net.minecraft.gametest.framework.GameTest;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.world.level.block.Blocks;
import net.minecraftforge.gametest.GameTestHolder;
import net.minecraftforge.gametest.PrefixGameTestTemplate;

@GameTestHolder(FreshLift.ID)
@PrefixGameTestTemplate(false)
public final class ElevatorGameTests {
    private ElevatorGameTests() { }
    private static CabinEntity setup(GameTestHelper helper) {
        for (int y = 1; y <= 8; y++) {
            helper.setBlock(new BlockPos(1, y, 2), (y == 1 || y == 6) ? FreshLift.FLOOR.get() : FreshLift.GUIDE.get());
            helper.setBlock(new BlockPos(4, y, 2), FreshLift.GUIDE.get());
            helper.setBlock(new BlockPos(1, y, 3), FreshLift.GUIDE.get());
            helper.setBlock(new BlockPos(4, y, 3), FreshLift.GUIDE.get());
        }
        for (int x = 2; x <= 3; x++) for (int z = 2; z <= 3; z++) helper.setBlock(new BlockPos(x, 0, z), Blocks.STONE);
        BlockPos origin = helper.absolutePos(new BlockPos(2, 1, 2));
        CabinEntity cabin = FreshLift.CABIN.get().create(helper.getLevel());
        if (cabin == null) throw new IllegalStateException("Cabin creation failed");
        cabin.initialise(origin.getX(), origin.getZ(), origin.getY());
        if (!helper.getLevel().addFreshEntity(cabin)) throw new IllegalStateException("Could not spawn cabin");
        return cabin;
    }
    @GameTest(template = "shaft_test", timeoutTicks = 260)
    public static void travelsUpAndDown(GameTestHelper helper) {
        CabinEntity cabin = setup(helper);
        int bottom = helper.absolutePos(new BlockPos(2, 1, 2)).getY();
        if (!cabin.requestFloor(bottom + 5)) throw new IllegalStateException("Top floor not accepted");
        helper.runAtTickTime(20, () -> {
            if (cabin.getY() <= bottom || cabin.getY() >= bottom + 5) throw new IllegalStateException("Cabin should be travelling gradually");
        });
        helper.runAtTickTime(90, () -> {
            if (Math.abs(cabin.getY() - bottom - 5) > 0.001) throw new IllegalStateException("Did not reach top floor");
            if (!cabin.requestFloor(bottom)) throw new IllegalStateException("Bottom floor not accepted");
        });
        helper.runAtTickTime(180, () -> {
            if (Math.abs(cabin.getY() - bottom) > 0.001) throw new IllegalStateException("Did not return to bottom floor");
            helper.succeed();
        });
    }
    @GameTest(template = "shaft_test", timeoutTicks = 200)
    public static void callPanelUsesDirectionAndShowsFloor(GameTestHelper helper) {
        CabinEntity cabin = setup(helper);
        int bottom = helper.absolutePos(new BlockPos(2, 1, 2)).getY();
        BlockPos panelPos = new BlockPos(0, 6, 1);
        helper.setBlock(panelPos, FreshLift.CALL_PANEL.get());
        if (!(helper.getBlockEntity(panelPos) instanceof CallPanelEntity panel)) throw new IllegalStateException("Panel block entity missing");
        if (panel.call(1)) throw new IllegalStateException("There is no floor above the top floor");
        if (!panel.call(-1)) throw new IllegalStateException("Down call should succeed");
        if (panel.call(-1)) throw new IllegalStateException("A moving cabin should not accept another call");
        if (!cabin.canSelectFloor(bottom) || cabin.canSelectFloor(bottom + 6)) throw new IllegalStateException("Direction selection is wrong");
        helper.runAtTickTime(110, () -> {
            if (Math.abs(cabin.getY() - bottom - 5) > 0.001) throw new IllegalStateException("Called cabin did not arrive");
            if (panel.displayFloor() != 2) throw new IllegalStateException("Panel floor display did not update");
            if (!cabin.selectFloor(bottom)) throw new IllegalStateException("Down destination rejected");
            if (cabin.requestedDirection() != 0) throw new IllegalStateException("Direction should reset after selecting floor");
            helper.succeed();
        });
    }
    @GameTest(template = "shaft_test", timeoutTicks = 150)
    public static void landingDoorFollowsCabin(GameTestHelper helper) {
        CabinEntity cabin = setup(helper);
        BlockPos local = new BlockPos(2,1,1), base = helper.absolutePos(local);
        var door = FreshLift.LANDING_DOOR.get(); var state=door.defaultBlockState();
        helper.getLevel().setBlock(base,state,3);
        door.setPlacedBy(helper.getLevel(),base,state,null,net.minecraft.world.item.ItemStack.EMPTY);
        int bottom=helper.absolutePos(new BlockPos(2,1,2)).getY();
        helper.runAtTickTime(15, () -> {
            if (!helper.getLevel().getBlockState(base).getValue(LandingDoorBlock.OPEN)) throw new IllegalStateException("Door did not open at cabin");
            if (!cabin.requestFloor(bottom+5)) throw new IllegalStateException("Cabin could not depart");
        });
        helper.runAtTickTime(25, () -> {
            if (helper.getLevel().getBlockState(base).getValue(LandingDoorBlock.OPEN)) throw new IllegalStateException("Door remained open after departure");
        });
        helper.runAtTickTime(110, () -> {
            if (helper.getLevel().getBlockState(base).getValue(LandingDoorBlock.OPEN)) throw new IllegalStateException("Door open without cabin");
            helper.getLevel().destroyBlock(base.above().east(),false);
            if (!helper.getLevel().getBlockState(base).isAir()) throw new IllegalStateException("Door parts not removed together");
            helper.succeed();
        });
    }
    @GameTest(template = "shaft_test", timeoutTicks = 100)
    public static void stopsIfRailBreaks(GameTestHelper helper) {
        CabinEntity cabin = setup(helper);
        int bottom = helper.absolutePos(new BlockPos(2, 1, 2)).getY();
        if (!cabin.requestFloor(bottom + 5)) throw new IllegalStateException("Top floor not accepted");
        double[] stopped = {0};
        helper.runAtTickTime(20, () -> helper.setBlock(new BlockPos(1, 3, 3), Blocks.AIR));
        helper.runAtTickTime(25, () -> stopped[0] = cabin.getY());
        helper.runAtTickTime(45, () -> {
            if (Math.abs(cabin.getY() - stopped[0]) > 0.001) throw new IllegalStateException("Cabin kept moving without its guide rail");
            if (cabin.getY() >= bottom + 5) throw new IllegalStateException("Cabin should stop before destination");
            helper.succeed();
        });
    }
}
