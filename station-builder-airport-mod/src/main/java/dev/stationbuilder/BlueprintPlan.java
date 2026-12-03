package dev.stationbuilder;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import net.minecraft.core.BlockPos;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.Property;
import net.minecraftforge.registries.ForgeRegistries;

/** Explicit exported building blueprints, with state properties retained and rotated. */
public final class BlueprintPlan {
    private record Cell(int x,int y,int z,int paletteIndex) {}
    private record Template(List<String> palette,List<Cell> cells) {}
    private static final Map<String,Template> TEMPLATES = new HashMap<>();
    private BlueprintPlan() {}
    private static Template load(String name) {
        synchronized (TEMPLATES) {
            return TEMPLATES.computeIfAbsent(name, key -> {
                String file="/assets/station_builder/blueprints/"+key+".json";
                try (InputStream in=BlueprintPlan.class.getResourceAsStream(file)) {
                    if (in==null) throw new IllegalStateException("Missing blueprint " + file);
                    JsonObject root=JsonParser.parseReader(new InputStreamReader(in,StandardCharsets.UTF_8)).getAsJsonObject();
                    List<String> palette=new ArrayList<>(); root.getAsJsonArray("palette").forEach(p->palette.add(p.getAsString()));
                    List<Cell> cells=new ArrayList<>();
                    for (var el:root.getAsJsonArray("blocks")) {
                        JsonArray b=el.getAsJsonArray();
                        int idx=b.get(3).getAsInt();
                        if(idx<0 || idx>=palette.size()) throw new IllegalArgumentException("Invalid palette index in "+file);
                        cells.add(new Cell(b.get(0).getAsInt(),b.get(1).getAsInt(),b.get(2).getAsInt(),idx));
                    }
                    return new Template(List.copyOf(palette),List.copyOf(cells));
                } catch(Exception ex) { throw new IllegalStateException("Could not load blueprint "+file,ex); }
            });
        }
    }
    private static String name(int style) {
        return switch(style) {
            case StructurePlan.GREEN -> "green";
            case StructurePlan.TERMINAL -> "terminal";
            case StructurePlan.MALL -> "mall";
            case StructurePlan.FACTORY -> "factory";
            case StructurePlan.AIRPORT -> "airport";
            default -> throw new IllegalArgumentException("Not a blueprint: "+style);
        };
    }
    public static boolean supports(int style) { return style==StructurePlan.GREEN || style==StructurePlan.TERMINAL || style==StructurePlan.MALL || style==StructurePlan.FACTORY || style==StructurePlan.AIRPORT; }
    public static boolean factoryModAvailable() {
        return ForgeRegistries.BLOCKS.containsKey(new ResourceLocation("samosbor_locksmith","lathe")) &&
               ForgeRegistries.BLOCKS.containsKey(new ResourceLocation("samosbor_locksmith","terminal")) &&
               ForgeRegistries.BLOCKS.containsKey(new ResourceLocation("samosbor_locksmith","intake")) &&
               ForgeRegistries.BLOCKS.containsKey(new ResourceLocation("samosbor_locksmith","conveyor"));
    }
    public static boolean airportModAvailable() {
        return ForgeRegistries.BLOCKS.containsKey(new ResourceLocation("airport_baggage","belt")) &&
               ForgeRegistries.BLOCKS.containsKey(new ResourceLocation("airport_baggage","slope")) &&
               ForgeRegistries.BLOCKS.containsKey(new ResourceLocation("airport_baggage","curtain_belt"));
    }
    private static <T extends Comparable<T>> BlockState apply(BlockState state, Property<T> property,String value) {
        return state.setValue(property,property.getValue(value).orElseThrow(()->new IllegalArgumentException("Invalid value: "+property.getName()+"="+value)));
    }
    static BlockState parseState(String encoded) {
        int at=encoded.indexOf('['); String id=at<0?encoded:encoded.substring(0,at);
        ResourceLocation location=new ResourceLocation(id);
        Block block=ForgeRegistries.BLOCKS.getValue(location);
        if ((block==null || block==Blocks.AIR) && (location.getNamespace().equals("samosbor_locksmith") || location.getNamespace().equals("airport_baggage"))) return Blocks.BARRIER.defaultBlockState();
        if(block==null || block==Blocks.AIR) throw new IllegalStateException("Unknown blueprint block: "+id);
        BlockState state=block.defaultBlockState();
        if(at>=0) {
            if(!encoded.endsWith("]")) throw new IllegalArgumentException("Malformed block state: "+encoded);
            for(String item:encoded.substring(at+1,encoded.length()-1).split(",")) {
                String[] pair=item.split("=",2);
                if(pair.length!=2) throw new IllegalArgumentException("Malformed property: "+item);
                Property<?> property=block.getStateDefinition().getProperty(pair[0]);
                if(property==null) throw new IllegalArgumentException("Unknown property: "+encoded);
                state=apply(state,property,pair[1]);
            }
        }
        return state;
    }
    public static Map<BlockPos,BlockState> create(BlockPos anchor,int turns,int style) {
        Template template=load(name(style));
        Rotation rot=switch(turns&3) {case 1 -> Rotation.CLOCKWISE_90; case 2 -> Rotation.CLOCKWISE_180; case 3 -> Rotation.COUNTERCLOCKWISE_90; default -> Rotation.NONE;};
        List<BlockState> palette=new ArrayList<>();
        for(String s:template.palette()) palette.add(parseState(s).rotate(rot));
        Map<BlockPos,BlockState> out=new LinkedHashMap<>(template.cells().size()*2);
        for(Cell cell:template.cells()) {
            BlockPos p=StationPlan.rotate(anchor,cell.x(),cell.y(),cell.z(),turns);
            if(out.put(p,palette.get(cell.paletteIndex()))!=null) throw new IllegalStateException("Duplicate blueprint coordinate "+p);
        }
        return out;
    }
}
