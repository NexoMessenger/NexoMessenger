package dev.station.mtr;

import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class TransitionTrackerTest {
    @Test void departureRequiresObservedStoppedTrainThenMovement() {
        var tracker = new TransitionTracker();
        var train = new Object();
        assertTrue(tracker.update(List.of(new TransitionTracker.Observation(train, 4, true, false)), 0).isEmpty());
        var events = tracker.update(List.of(new TransitionTracker.Observation(train, 0, false, true)), 1000);
        assertEquals(1, events.size());
        assertEquals(4, events.get(0).platform());
        assertEquals(1, tracker.update(List.of(new TransitionTracker.Observation(train, 0, false, true)), 2000).size());
        assertTrue(tracker.update(List.of(), 21000).isEmpty());
    }
    @Test void disappearanceAndInitialMovementAreNotDepartures() {
        var tracker = new TransitionTracker();
        var train = new Object();
        tracker.update(List.of(new TransitionTracker.Observation(train, 4, true, false)), 0);
        assertTrue(tracker.update(List.of(), 1000).isEmpty());
        assertTrue(tracker.update(List.of(new TransitionTracker.Observation(train, 0, false, true)), 2000).isEmpty());
    }
    @Test void countdownIsExplicitlyRelativeTime() {
        assertEquals("0с", MtrReader.countdown(0, 1000));
        assertEquals("1с", MtrReader.countdown(1001, 1000));
        assertEquals("1мин", MtrReader.countdown(61000, 1000));
        assertEquals("2мин", MtrReader.countdown(62000, 1000));
    }
}
