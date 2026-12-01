package dev.station.mtr;

import net.minecraft.core.BlockPos;
import net.minecraft.world.level.Level;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.*;

/** Experimental reflection adapter for the MTR 3.2.2 source layout. */
final class MtrReader {
    record Row(String number, String category, String destination, String arrival, String departure, String track, String delay) { }
    record Result(String station, List<Row> rows) { }
    private record Predicted(long time, long route, long platform, Row row) { }
    private final Class<?> railway = Class.forName("mtr.data.RailwayData");
    private final Class<?> cacheClass = Class.forName("mtr.data.DataCache");
    private final Class<?> siding = Class.forName("mtr.data.Siding");
    private final Class<?> train = Class.forName("mtr.data.Train");
    private final Field trains = privateField(siding, "trains");
    private final Field nextStop = privateField(train, "nextStoppingIndex");
    private final Method instance = railway.getMethod("getInstance", Level.class);
    private final Method getStation = railway.getMethod("getStation", Set.class, cacheClass, BlockPos.class);
    private final Method getSchedules = railway.getMethod("getSchedulesForStation", Map.class, long.class);
    private final Method trainSpeed = train.getMethod("getSpeed");
    private final Method elapsed = train.getMethod("getElapsedDwellTicks");
    private final Method onRoute = train.getMethod("isOnRoute");

    MtrReader() throws ReflectiveOperationException { }

    Result read(Level level, BlockPos position, TransitionTracker tracker, long now) throws ReflectiveOperationException {
        Object data = instance.invoke(null, level);
        if (data == null) throw new IllegalStateException("MTR data is not yet available");
        Object cache = field(data, "dataCache");
        Object station = getStation.invoke(null, field(data, "stations"), cache, position);
        if (station == null) throw new IllegalStateException("Табло находится вне станции MTR");
        long stationId = longField(station, "id");
        Map<?, ?> platformStations = (Map<?, ?>) field(cache, "platformIdToStation");
        Map<?, ?> platforms = (Map<?, ?>) field(cache, "platformIdMap");
        Map<?, ?> routes = (Map<?, ?>) field(cache, "routeIdMap");
        Map<Long, List<?>> schedules = new HashMap<>();
        getSchedules.invoke(data, schedules, stationId);

        List<Predicted> predicted = new ArrayList<>();
        for (Map.Entry<Long, List<?>> entry : schedules.entrySet()) {
            for (Object schedule : entry.getValue()) {
                long time = longField(schedule, "arrivalMillis");
                if (time < now - 30_000L) continue;
                long routeId = longField(schedule, "routeId");
                Object route = routes.get(routeId);
                if (route == null) continue;
                int index = ((Number) field(schedule, "currentStationIndex")).intValue();
                String destination = (String) route.getClass().getMethod("getDestination", int.class).invoke(route, index);
                if (destination == null || destination.isBlank()) {
                    long lastPlatform = ((Number) route.getClass().getMethod("getLastPlatformId").invoke(route)).longValue();
                    Object terminal = platformStations.get(lastPlatform);
                    destination = terminal == null ? "" : text(terminal, "name");
                }
                Object platform = platforms.get(entry.getKey());
                predicted.add(new Predicted(time, routeId, entry.getKey(),
                        new Row("", "", destination, countdown(time, now), "", platform == null ? "" : text(platform, "name"), "")));
            }
        }
        predicted.sort(Comparator.comparingLong(Predicted::time));

        List<TransitionTracker.Observation> observations = new ArrayList<>();
        for (Object sid : (Set<?>) field(data, "sidings")) {
            for (Object t : (Set<?>) trains.get(sid)) {
                if (!(Boolean) onRoute.invoke(t)) continue;
                float speed = ((Number) trainSpeed.invoke(t)).floatValue();
                float ticks = ((Number) elapsed.invoke(t)).floatValue();
                List<?> path = (List<?>) field(t, "path");
                int index = ((Number) nextStop.get(t)).intValue();
                long platformId = index >= 0 && index < path.size() ? longField(path.get(index), "savedRailBaseId") : 0;
                Object platformStation = platformStations.get(platformId);
                boolean belongs = platformStation != null && longField(platformStation, "id") == stationId;
                observations.add(new TransitionTracker.Observation(t, belongs ? platformId : 0, belongs && ticks > 0 && Math.abs(speed) < 0.00001f, Math.abs(speed) > 0.00001f));
            }
        }
        List<TransitionTracker.Departure> departures = tracker.update(observations, now);
        List<Row> rows = new ArrayList<>();
        for (TransitionTracker.Observation observation : observations) {
            if (observation.stopped()) rows.add(new Row("", "ПРИБЫЛ", "", "", "", platformName(platforms, observation.platform()), ""));
        }
        for (TransitionTracker.Departure departure : departures) {
            rows.add(new Row("", "ОТПРАВЛЕН", "", "", "", platformName(platforms, departure.platform()), ""));
        }
        // Assign labels only to the nearest seven predictions. They are visual, not MTR data.
        List<Predicted> nearest = predicted.subList(0, Math.min(7, predicted.size()));
        List<PredictionCategories.Prediction> categoryInputs = new ArrayList<>();
        for (Predicted prediction : nearest) {
            categoryInputs.add(new PredictionCategories.Prediction(prediction.route(), prediction.platform(), prediction.time()));
        }
        List<String> categories = tracker.categories().assign(categoryInputs, now);
        for (int i = 0; i < nearest.size(); i++) {
            Row r = nearest.get(i).row();
            rows.add(new Row(r.number(), categories.get(i), r.destination(), r.arrival(), r.departure(), r.track(), r.delay()));
        }
        return new Result(text(station, "name"), rows.subList(0, Math.min(7, rows.size())));
    }

    static String countdown(long arrival, long now) {
        long seconds = Math.max(0, (arrival - now + 999) / 1000);
        if (seconds < 60) return seconds + "с";
        return Math.min((seconds + 59) / 60, 9999) + "мин";
    }

    private static String platformName(Map<?, ?> platforms, long id) throws ReflectiveOperationException {
        Object platform = platforms.get(id);
        return platform == null ? "" : text(platform, "name");
    }
    private static Field privateField(Class<?> type, String name) throws ReflectiveOperationException {
        Field field = type.getDeclaredField(name);
        field.setAccessible(true);
        return field;
    }
    private static Object field(Object object, String name) throws ReflectiveOperationException {
        return object.getClass().getField(name).get(object);
    }
    private static long longField(Object object, String name) throws ReflectiveOperationException {
        return ((Number) field(object, name)).longValue();
    }
    private static String text(Object object, String name) throws ReflectiveOperationException {
        Object value = field(object, name);
        return value == null ? "" : value.toString();
    }
}
