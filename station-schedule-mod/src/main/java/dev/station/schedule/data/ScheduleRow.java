package dev.station.schedule.data;

import dev.station.schedule.ScheduleConstants;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.FriendlyByteBuf;

/**
 * Одна строка расписания на вокзальном табло.
 */
public record ScheduleRow(
        String trainNumber,
        String category,
        String destination,
        String arrival,
        String departure,
        String track,
        String delay
) {
    public static final ScheduleRow EMPTY = new ScheduleRow("", "", "", "", "", "", "");

    public ScheduleRow sanitized() {
        return new ScheduleRow(
                ScheduleConstants.sanitizeField(trainNumber, ScheduleConstants.MAX_TRAIN_NO),
                ScheduleConstants.sanitizeField(category, ScheduleConstants.MAX_CATEGORY),
                ScheduleConstants.sanitizeField(destination, ScheduleConstants.MAX_DESTINATION),
                ScheduleConstants.sanitizeField(arrival, ScheduleConstants.MAX_ARRIVAL),
                ScheduleConstants.sanitizeField(departure, ScheduleConstants.MAX_DEPARTURE),
                ScheduleConstants.sanitizeField(track, ScheduleConstants.MAX_TRACK),
                ScheduleConstants.sanitizeField(delay, ScheduleConstants.MAX_DELAY)
        );
    }

    public boolean isEmpty() {
        return trainNumber.isEmpty()
                && category.isEmpty()
                && destination.isEmpty()
                && arrival.isEmpty()
                && departure.isEmpty()
                && track.isEmpty()
                && delay.isEmpty();
    }

    public CompoundTag toTag() {
        ScheduleRow clean = sanitized();
        CompoundTag tag = new CompoundTag();
        tag.putString("TrainNumber", clean.trainNumber);
        tag.putString("Category", clean.category);
        tag.putString("Destination", clean.destination);
        tag.putString("Arrival", clean.arrival);
        tag.putString("Departure", clean.departure);
        tag.putString("Track", clean.track);
        tag.putString("Delay", clean.delay);
        return tag;
    }

    public static ScheduleRow fromTag(CompoundTag tag) {
        if (tag == null) {
            return EMPTY;
        }
        return new ScheduleRow(
                tag.getString("TrainNumber"),
                tag.getString("Category"),
                tag.getString("Destination"),
                tag.getString("Arrival"),
                tag.getString("Departure"),
                tag.getString("Track"),
                tag.getString("Delay")
        ).sanitized();
    }

    public void writeToBuf(FriendlyByteBuf buf) {
        ScheduleRow clean = sanitized();
        buf.writeUtf(clean.trainNumber, ScheduleConstants.MAX_TRAIN_NO);
        buf.writeUtf(clean.category, ScheduleConstants.MAX_CATEGORY);
        buf.writeUtf(clean.destination, ScheduleConstants.MAX_DESTINATION);
        buf.writeUtf(clean.arrival, ScheduleConstants.MAX_ARRIVAL);
        buf.writeUtf(clean.departure, ScheduleConstants.MAX_DEPARTURE);
        buf.writeUtf(clean.track, ScheduleConstants.MAX_TRACK);
        buf.writeUtf(clean.delay, ScheduleConstants.MAX_DELAY);
    }

    public static ScheduleRow readFromBuf(FriendlyByteBuf buf) {
        return new ScheduleRow(
                buf.readUtf(ScheduleConstants.MAX_TRAIN_NO),
                buf.readUtf(ScheduleConstants.MAX_CATEGORY),
                buf.readUtf(ScheduleConstants.MAX_DESTINATION),
                buf.readUtf(ScheduleConstants.MAX_ARRIVAL),
                buf.readUtf(ScheduleConstants.MAX_DEPARTURE),
                buf.readUtf(ScheduleConstants.MAX_TRACK),
                buf.readUtf(ScheduleConstants.MAX_DELAY)
        ).sanitized();
    }
}
