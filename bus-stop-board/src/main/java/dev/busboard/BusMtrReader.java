package dev.busboard;

import net.minecraft.core.BlockPos;
import net.minecraft.world.level.Level;
import java.lang.reflect.Method;
import java.util.*;

/** MTR 3.x internals; exact hotfix compatibility must be checked in-game. */
final class BusMtrReader {
    private final Class<?> railway = Class.forName("mtr.data.RailwayData");
    private final Class<?> cacheClass = Class.forName("mtr.data.DataCache");
    private final Method instance = railway.getMethod("getInstance", Level.class);
    private final Method stationAt = railway.getMethod("getStation", Set.class, cacheClass, BlockPos.class);
    private final Method schedulesAt = railway.getMethod("getSchedulesForStation", Map.class, long.class);
    BusMtrReader() throws ReflectiveOperationException { }
    private record Predicted(long time, BoardSnapshot.Row row) { }

    BoardSnapshot read(Level level, BlockPos pos, long now) throws ReflectiveOperationException {
        Object data=instance.invoke(null, level);
        if (data==null) return new BoardSnapshot("НЕТ ДАННЫХ MTR", List.of());
        Object cache=field(data,"dataCache");
        Object station=stationAt.invoke(null,field(data,"stations"),cache,pos);
        if (station==null) return new BoardSnapshot("ВНЕ ОСТАНОВКИ MTR", List.of());
        Map<?,?> routes=(Map<?,?>)field(cache,"routeIdMap");
        Map<?,?> platformStations=(Map<?,?>)field(cache,"platformIdToStation");
        Map<Long,List<?>> schedules=new HashMap<>();
        schedulesAt.invoke(data,schedules,longField(station,"id"));
        List<Predicted> predictions=new ArrayList<>();
        for (List<?> entries:schedules.values()) for (Object entry:entries) {
            long when=longField(entry,"arrivalMillis");
            if (when < now-5_000) continue;
            Object route=routes.get(longField(entry,"routeId"));
            if (route==null) continue;
            int index=((Number)field(entry,"currentStationIndex")).intValue();
            String destination=(String)route.getClass().getMethod("getDestination",int.class).invoke(route,index);
            if (destination==null || destination.isBlank()) {
                long last=((Number)route.getClass().getMethod("getLastPlatformId").invoke(route)).longValue();
                Object terminal=platformStations.get(last);
                destination=terminal==null ? "" : text(terminal,"name");
            }
            predictions.add(new Predicted(when, new BoardSnapshot.Row(text(route,"name"),destination,countdown(when,now))));
        }
        predictions.sort(Comparator.comparingLong(Predicted::time));
        List<BoardSnapshot.Row> rows=predictions.stream().limit(4).map(Predicted::row).toList();
        return new BoardSnapshot(rows.isEmpty() ? "НЕТ ПРИБЫТИЙ" : "",rows);
    }
    static String countdown(long arrival,long now) {
        long seconds=Math.max(0,(arrival-now+999)/1000);
        if(seconds<60) return seconds+" С";
        return Math.min((seconds+59)/60,9999)+" МИН";
    }
    private static Object field(Object object,String name) throws ReflectiveOperationException { return object.getClass().getField(name).get(object); }
    private static long longField(Object object,String name) throws ReflectiveOperationException { return ((Number)field(object,name)).longValue(); }
    private static String text(Object object,String name) throws ReflectiveOperationException { Object value=field(object,name); return value==null ? "" : value.toString(); }
}
