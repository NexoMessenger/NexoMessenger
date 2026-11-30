package dev.lift.fresh.block;

/** North-facing panel, local hit coordinates between zero and one. */
public final class PanelButtons {
    private PanelButtons() { }
    public static int direction(double x, double y) {
        if (x < 5.0 / 16.0 || x > 11.0 / 16.0) return 0;
        if (y >= 6.0 / 16.0 && y <= 10.0 / 16.0) return 1;
        if (y >= 1.0 / 16.0 && y <= 5.0 / 16.0) return -1;
        return 0;
    }
}
