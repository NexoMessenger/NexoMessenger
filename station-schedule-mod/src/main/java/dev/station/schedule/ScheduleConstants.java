package dev.station.schedule;

import java.util.Locale;

public final class ScheduleConstants {
    public static final String MODID = "station_schedule";

    public static final int ROW_COUNT = 7;
    public static final int BOARD_BLOCKS_W = 4;
    public static final int BOARD_BLOCKS_H = 2;

    public static final int BOARD_PIXEL_W = 416;
    public static final int BOARD_PIXEL_H = 208;
    public static final int BOARD_TEX_W = 512;
    public static final int BOARD_TEX_H = 256;

    public static final int GUI_WIDTH = 408;
    public static final int GUI_HEIGHT = 236;
    public static final int GUI_TEX_W = 512;
    public static final int GUI_TEX_H = 256;

    public static final String DEFAULT_UPPER_LINE = "Добро пожаловать !";

    public static final int MAX_UPPER_LINE = 48;
    public static final int MAX_TRAIN_NO = 8;
    public static final int MAX_CATEGORY = 12;
    public static final int MAX_DESTINATION = 22;
    public static final int MAX_ARRIVAL = 7;
    public static final int MAX_DEPARTURE = 7;
    public static final int MAX_TRACK = 4;
    public static final int MAX_DELAY = 6;

    public static final double MAX_INTERACT_DIST_SQR = 144.0D; // 12 blocks (generous for 4x2 wide board)

    private ScheduleConstants() {
    }

    /**
     * Очищает строку от управляющих символов и безопасно ограничивает длину.
     */
    public static String sanitizeField(String raw, int maxLen) {
        if (raw == null || maxLen <= 0) {
            return "";
        }
        StringBuilder sb = new StringBuilder(Math.min(raw.length(), maxLen));
        for (int i = 0; i < raw.length(); i++) {
            char ch = raw.charAt(i);
            if (ch >= 32 && ch != 127) {
                sb.append(ch);
            }
        }
        String trimmed = sb.toString().trim();
        if (trimmed.length() <= maxLen) {
            return trimmed;
        }
        int cut = maxLen;
        if (Character.isHighSurrogate(trimmed.charAt(cut - 1))) {
            cut--;
        }
        return trimmed.substring(0, Math.max(0, cut)).trim();
    }

    /**
     * Переводит игровое время мира Minecraft (dayTime: 0 = 06:00) в формат ЧЧ:ММ.
     */
    public static String formatWorldClock(long dayTime, boolean showColon) {
        long normalizedTicks = ((dayTime % 24000L) + 24000L) % 24000L;
        long totalMinutes = ((normalizedTicks + 6000L) % 24000L) * 60L / 1000L;
        int hours = (int) ((totalMinutes / 60L) % 24L);
        int minutes = (int) (totalMinutes % 60L);
        String sep = showColon ? ":" : " ";
        return String.format(Locale.ROOT, "%02d%s%02d", hours, sep, minutes);
    }
}
