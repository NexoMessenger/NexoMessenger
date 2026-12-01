package dev.station.mtr;

import java.util.*;

/** State stays in memory only: loading a world cannot invent a departure. */
final class TransitionTracker {
    record Observation(Object train, long platform, boolean stopped, boolean moving) { }
    record Departure(long platform, long expiresAt) { }
    private final Map<Object, Long> stopped = new IdentityHashMap<>();
    private final List<Departure> departures = new ArrayList<>();
    private final PredictionCategories categories = new PredictionCategories();

    PredictionCategories categories() { return categories; }

    List<Departure> update(List<Observation> observations, long now) {
        Map<Object, Long> next = new IdentityHashMap<>();
        for (Observation observation : observations) {
            Long previous = stopped.get(observation.train());
            if (previous != null && observation.moving()) {
                departures.add(new Departure(previous, now + 20_000));
            }
            if (observation.stopped() && observation.platform() != 0) {
                next.put(observation.train(), observation.platform());
            }
        }
        stopped.clear();
        stopped.putAll(next);
        departures.removeIf(value -> value.expiresAt() <= now);
        return List.copyOf(departures);
    }
}
