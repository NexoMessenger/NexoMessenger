package dev.station.mtr;

import java.util.ArrayList;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Random;
import java.util.Set;

/** Visual labels only: MTR's timetable does not provide the real category or a train ID. */
final class PredictionCategories {
    record Prediction(long route, long platform, long arrival) { }

    private static final long MATCH_WINDOW_MS = 120_000;
    private static final long RETAIN_MS = 120_000;
    private static final int MAX_ENTRIES = 64;
    private final List<Entry> entries = new ArrayList<>();
    private final Random random;

    PredictionCategories() { this(new Random()); }
    PredictionCategories(Random random) { this.random = random; }

    List<String> assign(List<Prediction> predictions, long now) {
        entries.removeIf(entry -> now < entry.lastSeen || now - entry.lastSeen > RETAIN_MS);
        Set<Entry> used = Collections.newSetFromMap(new IdentityHashMap<>());
        List<String> labels = new ArrayList<>(predictions.size());
        for (Prediction prediction : predictions) {
            Entry best = null;
            long bestDistance = MATCH_WINDOW_MS + 1;
            for (Entry candidate : entries) {
                if (used.contains(candidate) || candidate.route != prediction.route() || candidate.platform != prediction.platform()) continue;
                // Both timestamps are positive epoch milliseconds in MTR; guard overflow too.
                long diff;
                try { diff = Math.abs(Math.subtractExact(candidate.arrival, prediction.arrival())); }
                catch (ArithmeticException ignored) { continue; }
                if (diff >= 0 && diff < bestDistance) { best = candidate; bestDistance = diff; }
            }
            if (best == null) {
                if (entries.size() >= MAX_ENTRIES) {
                    // Discard an unseen entry rather than grow without bound.
                    for (Iterator<Entry> it = entries.iterator(); it.hasNext();) {
                        if (!used.contains(it.next())) { it.remove(); break; }
                    }
                }
                best = new Entry(prediction.route(), prediction.platform(), prediction.arrival(), now,
                        random.nextBoolean() ? "Фирменный" : "Скоростной");
                if (entries.size() < MAX_ENTRIES) entries.add(best);
            }
            best.arrival = prediction.arrival();
            best.lastSeen = now;
            used.add(best);
            labels.add(best.label);
        }
        return labels;
    }

    private static final class Entry {
        final long route;
        final long platform;
        final String label;
        long arrival;
        long lastSeen;
        Entry(long route, long platform, long arrival, long lastSeen, String label) {
            this.route = route;
            this.platform = platform;
            this.arrival = arrival;
            this.lastSeen = lastSeen;
            this.label = label;
        }
    }
}
