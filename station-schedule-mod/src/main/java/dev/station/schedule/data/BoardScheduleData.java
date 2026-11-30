package dev.station.schedule.data;

import dev.station.schedule.ScheduleConstants;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.Tag;
import net.minecraft.network.FriendlyByteBuf;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Полное состояние текста вокзального табло (верхняя строка + 7 строк поездов).
 * По умолчанию все 7 строк поездов полностью пустые (без зашитых городов).
 */
public final class BoardScheduleData {
    private final String upperLine;
    private final List<ScheduleRow> rows;

    public BoardScheduleData(String upperLine, List<ScheduleRow> inputRows) {
        this.upperLine = ScheduleConstants.sanitizeField(upperLine, ScheduleConstants.MAX_UPPER_LINE);
        List<ScheduleRow> normalized = new ArrayList<>(ScheduleConstants.ROW_COUNT);
        for (int i = 0; i < ScheduleConstants.ROW_COUNT; i++) {
            if (inputRows != null && i < inputRows.size() && inputRows.get(i) != null) {
                normalized.add(inputRows.get(i).sanitized());
            } else {
                normalized.add(ScheduleRow.EMPTY);
            }
        }
        this.rows = Collections.unmodifiableList(normalized);
    }

    public static BoardScheduleData createDefault() {
        return new BoardScheduleData(ScheduleConstants.DEFAULT_UPPER_LINE, Collections.emptyList());
    }

    public String upperLine() {
        return upperLine;
    }

    public List<ScheduleRow> rows() {
        return rows;
    }

    public ScheduleRow row(int index) {
        if (index < 0 || index >= ScheduleConstants.ROW_COUNT) {
            return ScheduleRow.EMPTY;
        }
        return rows.get(index);
    }

    public boolean hasAnyRowContent() {
        for (ScheduleRow r : rows) {
            if (!r.isEmpty()) {
                return true;
            }
        }
        return false;
    }

    public void saveToTag(CompoundTag tag) {
        tag.putString("UpperLine", upperLine);
        ListTag listTag = new ListTag();
        for (int i = 0; i < ScheduleConstants.ROW_COUNT; i++) {
            listTag.add(rows.get(i).toTag());
        }
        tag.put("Rows", listTag);
    }

    public static BoardScheduleData loadFromTag(CompoundTag tag) {
        if (tag == null) {
            return createDefault();
        }
        String upper = tag.contains("UpperLine", Tag.TAG_STRING)
                ? tag.getString("UpperLine")
                : ScheduleConstants.DEFAULT_UPPER_LINE;
        List<ScheduleRow> loaded = new ArrayList<>(ScheduleConstants.ROW_COUNT);
        if (tag.contains("Rows", Tag.TAG_LIST)) {
            ListTag listTag = tag.getList("Rows", Tag.TAG_COMPOUND);
            for (int i = 0; i < Math.min(listTag.size(), ScheduleConstants.ROW_COUNT); i++) {
                loaded.add(ScheduleRow.fromTag(listTag.getCompound(i)));
            }
        }
        return new BoardScheduleData(upper, loaded);
    }

    public void writeToBuf(FriendlyByteBuf buf) {
        buf.writeUtf(upperLine, ScheduleConstants.MAX_UPPER_LINE);
        for (int i = 0; i < ScheduleConstants.ROW_COUNT; i++) {
            rows.get(i).writeToBuf(buf);
        }
    }

    public static BoardScheduleData readFromBuf(FriendlyByteBuf buf) {
        String upper = buf.readUtf(ScheduleConstants.MAX_UPPER_LINE);
        List<ScheduleRow> readRows = new ArrayList<>(ScheduleConstants.ROW_COUNT);
        for (int i = 0; i < ScheduleConstants.ROW_COUNT; i++) {
            readRows.add(ScheduleRow.readFromBuf(buf));
        }
        return new BoardScheduleData(upper, readRows);
    }
}
