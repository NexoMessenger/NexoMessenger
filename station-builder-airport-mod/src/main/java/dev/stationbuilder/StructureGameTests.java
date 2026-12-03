package dev.stationbuilder;

import com.mojang.authlib.GameProfile;
import java.util.UUID;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.gametest.framework.GameTest;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.GameType;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.level.block.state.properties.DoubleBlockHalf;
import net.minecraft.world.level.block.state.properties.BedPart;
import net.minecraftforge.common.util.FakePlayerFactory;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraftforge.gametest.GameTestHolder;
import net.minecraftforge.gametest.PrefixGameTestTemplate;

@GameTestHolder(StationBuilder.ID)
@PrefixGameTestTemplate(false)
public final class StructureGameTests {
    @GameTest(template="test_room",timeoutTicks=300)
    public static void designedTowerIsActuallyPlaced(GameTestHelper h) {
        var level=h.getLevel();
        BlockPos anchor=h.absolutePos(new BlockPos(200,300,200));
        var plan=StructurePlan.blocks(anchor,1,StructurePlan.GREEN);
        for(var p:plan.keySet()) level.getChunkAt(p);
        level.setBlock(anchor.below(),Blocks.STONE.defaultBlockState(),3);
        var player=FakePlayerFactory.get(level,new GameProfile(UUID.randomUUID(),"BuildTest"));
        player.setPos(anchor.getX()+2,anchor.getY(),anchor.getZ()+2);
        player.setGameMode(GameType.CREATIVE);
        player.getInventory().setItem(0,new ItemStack(StationBuilder.TOOL.get()));
        player.getInventory().selected=0;
        // player lies outside the rotated house: x range is -28..+5 and z>=0;
        // stand just beyond its narrow front projection and within reach.
        player.setPos(anchor.getX()+5.5,anchor.getY(),anchor.getZ()-1.5);
        Network.build(player,new Network.Place(anchor,1,StructurePlan.GREEN));
        h.runAtTickTime(10,()->{
            BlockPos glass=StationPlan.rotate(anchor,2,1,0,1);
            BlockPos dl=StationPlan.rotate(anchor,5,5,11,1),du=dl.above();
            BlockPos bed=StationPlan.rotate(anchor,3,5,7,1);
            if (!level.getBlockState(glass).is(Blocks.BLACK_STAINED_GLASS)) {
                String reason="unknown";
                if (!player.isCreative()) reason="player not creative";
                else if (!player.getMainHandItem().is(StationBuilder.TOOL.get())) reason="tool not held";
                else if (anchor.distToCenterSqr(player.position())>64) reason="player too far";
                else {
                    for(var entry:plan.entrySet()) {
                        var p=entry.getKey();
                        if(level.isOutsideBuildHeight(p) || !level.getWorldBorder().isWithinBounds(p) || !level.hasChunkAt(p)) {reason="not loaded/outside: "+p;break;}
                        if(!level.mayInteract(player,p) || !level.getBlockState(p).isAir()) {reason="blocked at "+p+": "+level.getBlockState(p);break;}
                    }
                }
                throw new IllegalStateException("Blueprint was not placed: "+reason);
            }
            if (!level.getBlockState(dl).is(Blocks.OAK_DOOR) || level.getBlockState(dl).getValue(BlockStateProperties.DOUBLE_BLOCK_HALF)!=DoubleBlockHalf.LOWER || !level.getBlockState(du).is(Blocks.OAK_DOOR)) throw new IllegalStateException("Door pair broke");
            if (level.getBlockState(dl).getValue(BlockStateProperties.HORIZONTAL_FACING)!=Direction.EAST) throw new IllegalStateException("Door rotation wrong");
            if (!level.getBlockState(bed).is(Blocks.WHITE_BED) || level.getBlockState(bed).getValue(BlockStateProperties.BED_PART)!=BedPart.FOOT) throw new IllegalStateException("Bed lost");
            if (!level.getBlockState(StationPlan.rotate(anchor,3,5,8,1)).is(Blocks.WHITE_BED)) throw new IllegalStateException("Bed head lost");
            h.succeed();
        });
    }
    private static BlockPos placeNewBuilding(GameTestHelper h,int style,int dx,int rotation) {
        var level=h.getLevel();
        BlockPos anchor=h.absolutePos(new BlockPos(dx,300,200));
        var plan=StructurePlan.blocks(anchor,rotation,style);
        for(var p:plan.keySet()) level.getChunkAt(p);
        level.setBlock(anchor.below(),Blocks.STONE.defaultBlockState(),3);
        var player=FakePlayerFactory.get(level,new GameProfile(UUID.randomUUID(),"BuildTest"+dx));
        player.setPos(anchor.getX()+5.5,anchor.getY(),anchor.getZ()-1.5);
        player.setGameMode(GameType.CREATIVE);
        player.getInventory().setItem(0,new ItemStack(StationBuilder.TOOL.get()));
        player.getInventory().selected=0;
        Network.build(player,new Network.Place(anchor,rotation,style));
        return anchor;
    }
    @GameTest(template="test_room",timeoutTicks=300)
    public static void stationPlacesReal110BlockPlatforms(GameTestHelper h) {
        var level=h.getLevel(); var anchor=placeNewBuilding(h,StructurePlan.TERMINAL,800,1);
        h.runAtTickTime(10,()->{
            for(int z=31;z<=140;z++) {
                if(level.getBlockState(StationPlan.rotate(anchor,11,0,z,1)).isAir()) throw new IllegalStateException("Missing platform block at "+z);
                if(!level.getBlockState(StationPlan.rotate(anchor,24,0,z,1)).isAir()) throw new IllegalStateException("Rail corridor obstructed at "+z);
            }
            if(!level.getBlockState(StationPlan.rotate(anchor,11,0,141,1)).isAir()) throw new IllegalStateException("Platform too long");
            h.succeed();
        });
    }
    @GameTest(template="test_room",timeoutTicks=300)
    public static void mallPlacesThreeFloors(GameTestHelper h) {
        var level=h.getLevel(); var anchor=placeNewBuilding(h,StructurePlan.MALL,1400,1);
        h.runAtTickTime(10,()->{
            for(int y : new int[]{0,6,12}) if(level.getBlockState(StationPlan.rotate(anchor,5,y,5,1)).isAir()) throw new IllegalStateException("Missing mall floor "+y);
            if(!level.getBlockState(StationPlan.rotate(anchor,0,1,0,1)).is(Blocks.RED_CONCRETE)) throw new IllegalStateException("Mall facade missing");
            h.succeed();
        });
    }
    @GameTest(template="test_room",timeoutTicks=180)
    public static void plansAndModDependencyAreSafe(GameTestHelper h) {
        for(int style : new int[]{StructurePlan.GREEN,StructurePlan.TERMINAL,StructurePlan.MALL,StructurePlan.FACTORY}) {
            int expected=switch(style){case StructurePlan.GREEN->32796; case StructurePlan.TERMINAL->33853; case StructurePlan.MALL->36821; default->17240;};
            for(int rot=0;rot<4;rot++) if(StructurePlan.blocks(BlockPos.ZERO,rot,style).size()!=expected) throw new IllegalStateException("Bad size "+style+"/"+rot);
        }
        var factory=StructurePlan.blocks(BlockPos.ZERO,0,StructurePlan.FACTORY);
        if (!BlueprintPlan.factoryModAvailable()) {
            if(!factory.get(new BlockPos(19,1,16)).is(Blocks.BARRIER)) throw new IllegalStateException("Missing mod not marked");
        } else {
            var lathe=ForgeRegistries.BLOCKS.getValue(new ResourceLocation("samosbor_locksmith","lathe"));
            if(!factory.get(new BlockPos(19,1,16)).is(lathe)) throw new IllegalStateException("Real lathe not resolved");
        }
        var station=StructurePlan.blocks(BlockPos.ZERO,0,StructurePlan.TERMINAL);
        for(int z=31;z<141;z++) if(station.containsKey(new BlockPos(24,0,z))) throw new IllegalStateException("Track gap occupied");
        h.succeed();
    }
    @GameTest(template="test_room",timeoutTicks=300)
    public static void factoryPlacesActualMachineryWhenAvailable(GameTestHelper h) {
        boolean integration = "1".equals(System.getenv("INTEGRATION_WITH_LOCKSMITH"));
        if (integration && !BlueprintPlan.factoryModAvailable()) throw new IllegalStateException("Integration test did not load the locksmith mod");
        if (!integration && BlueprintPlan.factoryModAvailable()) throw new IllegalStateException("Standalone test unexpectedly loaded locksmith");
        if (!integration) { h.succeed(); return; }
        var level=h.getLevel(); var anchor=placeNewBuilding(h,StructurePlan.FACTORY,2000,1);
        h.runAtTickTime(10,()->{
            var lathe=ForgeRegistries.BLOCKS.getValue(new ResourceLocation("samosbor_locksmith","lathe"));
            var terminal=ForgeRegistries.BLOCKS.getValue(new ResourceLocation("samosbor_locksmith","terminal"));
            var intake=ForgeRegistries.BLOCKS.getValue(new ResourceLocation("samosbor_locksmith","intake"));
            var belt=ForgeRegistries.BLOCKS.getValue(new ResourceLocation("samosbor_locksmith","conveyor"));
            for(int z:new int[]{16,24,32}) for(int x:new int[]{19,25,31,37,46,52,58,64}) {
                var p=StationPlan.rotate(anchor,x,1,z,1);
                if(!level.getBlockState(p).is(lathe) || level.getBlockEntity(p)==null) throw new IllegalStateException("Missing working lathe at "+p);
            }
            var terminalPos=StationPlan.rotate(anchor,48,1,4,1);
            var intakePos=StationPlan.rotate(anchor,49,1,4,1);
            if (!level.getBlockState(terminalPos).is(terminal) || !level.getBlockState(intakePos).is(intake) || level.getBlockEntity(intakePos)==null) throw new IllegalStateException("Connected intake missing");
            for(int z=5;z<50;z++) {
                var p=StationPlan.rotate(anchor,49,1,z,1);
                if(!level.getBlockState(p).is(belt) || level.getBlockEntity(p)==null || level.getBlockState(p).getValue(BlockStateProperties.HORIZONTAL_FACING)!=Direction.WEST) throw new IllegalStateException("Belt missing or misrotated at "+p);
            }
            if(!level.getBlockState(StationPlan.rotate(anchor,49,1,50,1)).is(Blocks.CHEST)) throw new IllegalStateException("Warehouse chest missing");
            h.succeed();
        });
    }

    @GameTest(template="test_room",timeoutTicks=400)
    public static void airportPlacesRealBeltBlocks(GameTestHelper h) {
        boolean integration="1".equals(System.getenv("INTEGRATION_WITH_LOCKSMITH"));
        for(int r=0;r<4;r++) if(StructurePlan.blocks(BlockPos.ZERO,r,StructurePlan.AIRPORT).size()!=32151) throw new IllegalStateException("Airport plan changed size after rotation");
        if(!integration) {
            if(BlueprintPlan.airportModAvailable()) throw new IllegalStateException("Unexpected baggage mod in standalone test");
            if(!StructurePlan.blocks(BlockPos.ZERO,0,StructurePlan.AIRPORT).get(new BlockPos(27,1,26)).is(Blocks.BARRIER)) throw new IllegalStateException("Missing baggage dependency not marked");
            h.succeed();return;
        }
        if(!BlueprintPlan.airportModAvailable()) throw new IllegalStateException("Baggage dependency missing");
        var level=h.getLevel();var anchor=placeNewBuilding(h,StructurePlan.AIRPORT,2600,1);
        h.runAtTickTime(20,()->{
            var belt=ForgeRegistries.BLOCKS.getValue(new ResourceLocation("airport_baggage","belt"));
            var ramp=ForgeRegistries.BLOCKS.getValue(new ResourceLocation("airport_baggage","slope"));
            var curtain=ForgeRegistries.BLOCKS.getValue(new ResourceLocation("airport_baggage","curtain_belt"));
            for(int x:new int[]{27,37,47,57,67,77}) for(int z:new int[]{26,46}) {
                var p=StationPlan.rotate(anchor,x,1,z,1);
                if(!level.getBlockState(p).is(belt) || level.getBlockEntity(p)==null || level.getBlockState(p).getValue(BlockStateProperties.HORIZONTAL_FACING)!=Direction.WEST) throw new IllegalStateException("Missing/rotated feeder " + p);
            }
            var c=StationPlan.rotate(anchor,91,1,30,1);
            var r=StationPlan.rotate(anchor,92,1,30,1);
            var storage=StationPlan.rotate(anchor,99,-5,30,1);
            if(!level.getBlockState(c).is(curtain) || level.getBlockEntity(c)==null) throw new IllegalStateException("Missing curtain");
            if(!level.getBlockState(r).is(ramp) || level.getBlockEntity(r)==null) throw new IllegalStateException("Missing slope");
            if(!level.getBlockState(storage).is(Blocks.CHEST) || level.getBlockEntity(storage)==null) throw new IllegalStateException("Missing basement storage");
            h.succeed();
        });
    }
    @GameTest(template="test_room",timeoutTicks=300)
    public static void airportWillNotDigIntoOccupiedBasement(GameTestHelper h) {
        boolean integration="1".equals(System.getenv("INTEGRATION_WITH_LOCKSMITH"));
        if(!integration) { h.succeed();return; }
        var level=h.getLevel();var anchor=h.absolutePos(new BlockPos(3200,300,200));
        var plan=StructurePlan.blocks(anchor,0,StructurePlan.AIRPORT);
        for(var pos:plan.keySet()) level.getChunkAt(pos);
        level.setBlock(anchor.below(),Blocks.STONE.defaultBlockState(),3);
        var occupied=StationPlan.rotate(anchor,6,-5,20,0);
        level.setBlock(occupied,Blocks.DIAMOND_BLOCK.defaultBlockState(),3);
        var player=FakePlayerFactory.get(level,new GameProfile(UUID.randomUUID(),"AirportOccupied"));
        player.setPos(anchor.getX()-.5,anchor.getY(),anchor.getZ()+.5);player.setGameMode(GameType.CREATIVE);
        player.getInventory().setItem(0,new ItemStack(StationBuilder.TOOL.get()));player.getInventory().selected=0;
        Network.build(player,new Network.Place(anchor,0,StructurePlan.AIRPORT));
        if(!level.getBlockState(occupied).is(Blocks.DIAMOND_BLOCK)) throw new IllegalStateException("Existing block was removed");
        if(!level.getBlockState(anchor).isAir()) throw new IllegalStateException("Partial airport placed despite obstruction");
        h.succeed();
    }

}
