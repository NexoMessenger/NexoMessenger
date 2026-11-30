package dev.lift.fresh.entity;

/** Bounded acceleration and deceleration; positive speed magnitude in blocks per tick. */
public final class Motion {
    public static final double MAX_SPEED = 0.15;
    public static final double ACCELERATION = 0.012;
    private Motion() { }
    public static double nextStep(double distance, double speed) {
        double remaining = Math.abs(distance);
        if (remaining < 1.0e-8) return 0;
        double next = Math.min(MAX_SPEED, Math.min(Math.max(0, speed) + ACCELERATION,
                Math.sqrt(2 * ACCELERATION * remaining)));
        return Math.copySign(Math.min(remaining, next), distance);
    }
}
