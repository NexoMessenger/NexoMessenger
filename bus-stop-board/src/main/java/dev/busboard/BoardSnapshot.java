package dev.busboard;

import java.util.List;
import java.util.Objects;

/** Display data received only from the server, never user-entered. */
public record BoardSnapshot(String status, List<Row> rows) {
    public record Row(String route, String destination, String waiting) {
        public Row { route = clean(route, 16); destination = clean(destination, 40); waiting = clean(waiting, 12); }
    }
    public BoardSnapshot {
        status = clean(status, 40);
        rows = rows == null ? List.of() : rows.stream().filter(Objects::nonNull).limit(4).toList();
    }
    public static String clean(String value, int max) {
        if (value == null) return "";
        StringBuilder out = new StringBuilder();
        for (int i=0; i<value.length() && out.length()<max; i++) {
            char ch=value.charAt(i);
            if (Character.isISOControl(ch) || ch == '\u00a7' || ch == '|') ch=' ';
            out.append(ch);
        }
        return out.toString().trim();
    }
}
