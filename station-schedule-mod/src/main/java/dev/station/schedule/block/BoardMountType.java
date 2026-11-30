package dev.station.schedule.block;

import net.minecraft.util.StringRepresentable;

public enum BoardMountType implements StringRepresentable {
    WALL("wall"),
    FLUSH("flush"),
    RODS("rods");

    private final String serializedName;

    BoardMountType(String serializedName) {
        this.serializedName = serializedName;
    }

    @Override
    public String getSerializedName() {
        return serializedName;
    }
}
