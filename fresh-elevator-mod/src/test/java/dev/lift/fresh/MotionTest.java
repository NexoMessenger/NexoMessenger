package dev.lift.fresh;

import dev.lift.fresh.entity.Motion;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class MotionTest {
    @Test void reachesFloorsWithoutOvershootInEitherDirection() {
        for (double goal : new double[]{-15, -1, 1, 15}) {
            double position = 0, speed = 0;
            int ticks = 0;
            while (Math.abs(goal-position) > 1e-8 && ticks++ < 10000) {
                double step = Motion.nextStep(goal-position, speed);
                assertTrue(Math.abs(step) <= Motion.MAX_SPEED + 1e-9);
                assertTrue(Math.abs(step) <= Math.abs(goal-position) + 1e-9);
                position += step;
                speed = Math.abs(step);
            }
            assertEquals(goal, position, 1e-8);
            assertTrue(ticks > 1);
        }
    }
    @Test void startsGently() {
        assertEquals(Motion.ACCELERATION, Motion.nextStep(10, 0), 1e-9);
        assertEquals(0, Motion.nextStep(0, 0), 1e-9);
    }
}
