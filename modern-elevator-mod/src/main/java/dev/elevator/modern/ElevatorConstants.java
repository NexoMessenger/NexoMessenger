package dev.elevator.modern;

import java.util.Locale;

public final class ElevatorConstants {
    public static final String MODID = "modern_elevator";

    public static final int PORTAL_W = 2;
    public static final int PORTAL_H = 3;

    public static final float CABIN_WIDTH = 1.94F;
    public static final float CABIN_FLOOR_HEIGHT = 0.0625F; // 1/16 блока — вход без порожка!
    public static final float CABIN_TOTAL_HEIGHT = 2.88F;

    public static final double MAX_SPEED_PER_TICK = 0.125D; // 2.5 блока в секунду (плавный ход)
    public static final double MIN_SPEED_PER_TICK = 0.022D;
    public static final float DOOR_SPEED_PER_TICK = 0.065F; // ~0.75 сек на плавное открытие/закрытие
    public static final int AUTO_CLOSE_DELAY_TICKS = 110;   // ~5.5 сек стоянки с открытыми дверями

    public static final int GUI_WIDTH = 176;
    public static final int GUI_HEIGHT = 224;
    public static final int GUI_TEX_SIZE = 256;

    public static final int STATE_IDLE_OPEN = 0;
    public static final int STATE_CLOSING = 1;
    public static final int STATE_MOVING = 2;
    public static final int STATE_OPENING = 3;
    public static final int STATE_IDLE_CLOSED = 4;

    public static final int ACTION_GO_TO_FLOOR = 0;
    public static final int ACTION_OPEN_DOORS = 1;
    public static final int ACTION_CLOSE_DOORS = 2;

    private ElevatorConstants() {
    }

    /**
     * Вычисляет плавную скорость кабины за тик с мягким разгоном у старта и торможением у этажа.
     */
    public static double computeSmoothStep(double remainingDistance, double traveledDistance) {
        if (remainingDistance <= 0.0D) {
            return 0.0D;
        }
        double accelFactor = Math.min(1.0D, (traveledDistance + 0.18D) / 0.85D);
        double decelFactor = Math.min(1.0D, remainingDistance / 1.05D);
        double factor = Math.min(accelFactor, decelFactor);
        double speed = MIN_SPEED_PER_TICK + (MAX_SPEED_PER_TICK - MIN_SPEED_PER_TICK) * factor;
        return Math.min(remainingDistance, speed);
    }

    public static String formatCabinLcdFloor(int floorNumber, int moveDir) {
        int clamped = Math.max(0, Math.min(99, floorNumber));
        String arrow = moveDir > 0 ? " ↑" : (moveDir < 0 ? " ↓" : "");
        return String.format(Locale.ROOT, "%02d%s", clamped, arrow);
    }

    public static String formatHallDisplayFloor(int floorNumber, int moveDir) {
        int clamped = Math.max(0, Math.min(99, floorNumber));
        String prefix = moveDir > 0 ? "↑ " : (moveDir < 0 ? "↓ " : "· ");
        return prefix + clamped;
    }
}
