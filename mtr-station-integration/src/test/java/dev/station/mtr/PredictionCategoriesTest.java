package dev.station.mtr;

import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.Random;
import static org.junit.jupiter.api.Assertions.*;

class PredictionCategoriesTest {
    private static final class AlternatingRandom extends Random {
        private boolean value;
        @Override public boolean nextBoolean() { value = !value; return value; }
    }
    private static PredictionCategories.Prediction prediction(long route, long platform, long arrival) {
        return new PredictionCategories.Prediction(route, platform, arrival);
    }

    @Test void selectsOnlyTheTwoRequestedLabelsAndKeepsThemOnRefresh() {
        var categories = new PredictionCategories(new AlternatingRandom());
        var first = List.of(prediction(3, 7, 200_000), prediction(3, 7, 270_000));
        assertEquals(List.of("Фирменный", "Скоростной"), categories.assign(first, 100_000));
        // MTR's estimated arrival can move, and timetable rows can reorder.
        var updated = List.of(prediction(3, 7, 272_000), prediction(3, 7, 202_000));
        assertEquals(List.of("Скоростной", "Фирменный"), categories.assign(updated, 101_000));
        assertEquals(List.of("Скоростной", "Фирменный"), categories.assign(updated, 102_000));
    }

    @Test void distinguishesRouteAndPlatformAndExpiresMissingEntries() {
        var categories = new PredictionCategories(new AlternatingRandom());
        var a = prediction(1, 1, 200_000);
        var b = prediction(2, 1, 200_000);
        var c = prediction(1, 2, 200_000);
        assertEquals(List.of("Фирменный", "Скоростной", "Фирменный"), categories.assign(List.of(a, b, c), 100_000));
        assertEquals(List.of("Скоростной", "Фирменный"), categories.assign(List.of(b, c), 101_000));
        categories.assign(List.of(), 222_000);
        assertEquals(List.of("Скоростной"), categories.assign(List.of(a), 222_001));
    }

    @Test void usesSeparateAssignmentsForIdenticalPredictions() {
        var categories = new PredictionCategories(new AlternatingRandom());
        var a = prediction(1, 1, 300_000);
        assertEquals(List.of("Фирменный", "Скоростной"), categories.assign(List.of(a, a), 100_000));
        assertEquals(List.of("Фирменный", "Скоростной"), categories.assign(List.of(a, a), 101_000));
    }

    @Test void significantPredictionChangeStartsANewChoice() {
        var categories = new PredictionCategories(new AlternatingRandom());
        assertEquals(List.of("Фирменный"), categories.assign(List.of(prediction(1, 1, 300_000)), 100_000));
        assertEquals(List.of("Скоростной"), categories.assign(List.of(prediction(1, 1, 500_000)), 101_000));
    }
}
