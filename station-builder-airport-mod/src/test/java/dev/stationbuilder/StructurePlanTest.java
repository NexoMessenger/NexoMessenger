package dev.stationbuilder;

import static org.junit.jupiter.api.Assertions.*;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** Pure resource tests; BlockState/Forge registries are tested in GameTestServer. */
class StructurePlanTest {
    private static Map<String,String> load(String name) throws Exception {
        try(var input=StructurePlanTest.class.getResourceAsStream("/assets/station_builder/blueprints/"+name+".json")) {
            assertNotNull(input); JsonObject obj=JsonParser.parseReader(new InputStreamReader(input,StandardCharsets.UTF_8)).getAsJsonObject();
            var palette=obj.getAsJsonArray("palette"); var result=new HashMap<String,String>();
            for(var element:obj.getAsJsonArray("blocks")) {
                var row=element.getAsJsonArray(); var key=row.get(0).getAsInt()+","+row.get(1).getAsInt()+","+row.get(2).getAsInt();
                assertNull(result.put(key,palette.get(row.get(3).getAsInt()).getAsString()),"Duplicate position "+key);
            }
            return result;
        }
    }
    @Test void towerContainsApprovedFloorsAndPairedFurniture() throws Exception {
        var p=load("green");assertEquals(32796,p.size());
        assertEquals("minecraft:black_stained_glass",p.get("2,1,0"));
        assertTrue(p.get("5,5,11").contains("half=lower"));
        assertTrue(p.get("5,6,11").contains("half=upper"));
        assertTrue(p.get("3,5,7").contains("part=foot"));
        assertTrue(p.get("3,5,8").contains("part=head"));
        assertFalse(p.containsKey("10,5,25"));
    }
    @Test void otherPlansHaveCorrectCountsAndPlatformGaps() throws Exception {
        var p=load("terminal");assertEquals(33853,p.size());
        for(int z=31;z<141;z++) { assertTrue(p.containsKey("11,0,"+z));assertFalse(p.containsKey("24,0,"+z)); }
        assertFalse(p.containsKey("11,0,141"));
        assertFalse(p.values().stream().anyMatch(v->v.contains("rail")));
        assertEquals(36821,load("mall").size());
        var factory=load("factory");assertEquals(17240,factory.size());
        assertTrue(factory.get("48,1,4").startsWith("samosbor_locksmith:terminal"));
        assertTrue(factory.get("49,1,4").startsWith("samosbor_locksmith:intake"));
        for(int z=5;z<50;z++) assertTrue(factory.get("49,1,"+z).startsWith("samosbor_locksmith:conveyor"));
        assertTrue(factory.get("49,1,50").startsWith("minecraft:chest"));
    }
    @Test void airportBlueprintHasLowOpposedBeltsAndTwoWarehouses() throws Exception {
        var p=load("airport"); assertEquals(34643,p.size());
        assertEquals("airport_baggage:belt[facing=east]",p.get("40,1,30"));
        assertEquals("airport_baggage:belt[facing=west]",p.get("40,1,50"));
        assertEquals("airport_baggage:belt[facing=south]",p.get("27,1,26"));
        assertEquals("airport_baggage:curtain_belt[facing=east]",p.get("91,1,30"));
        assertEquals("airport_baggage:slope[facing=east]",p.get("92,1,30"));
        assertTrue(p.get("99,-5,30").startsWith("minecraft:chest"));
        assertTrue(p.get("11,-5,50").startsWith("minecraft:chest"));
        assertEquals("airport_baggage:belt[facing=east]",p.get("3,1,25"));
        assertEquals("airport_baggage:belt[facing=south]",p.get("14,1,25"));
        assertEquals("airport_baggage:belt[facing=west]",p.get("14,1,31"));
        assertEquals("airport_baggage:belt[facing=north]",p.get("3,1,31"));
    }

}
