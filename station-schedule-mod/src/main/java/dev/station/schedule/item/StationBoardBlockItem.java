package dev.station.schedule.item;

import dev.station.schedule.data.BoardScheduleData;
import net.minecraft.ChatFormatting;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.Tag;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import org.jetbrains.annotations.Nullable;

import java.util.List;

public class StationBoardBlockItem extends BlockItem {
    public StationBoardBlockItem(Block block, Properties properties) {
        super(block, properties);
    }

    @Override
    public void appendHoverText(
            ItemStack stack,
            @Nullable Level level,
            List<Component> tooltip,
            TooltipFlag flag
    ) {
        tooltip.add(Component.translatable("tooltip.station_schedule.board_size").withStyle(ChatFormatting.GRAY));
        CompoundTag tag = stack.getTag();
        if (tag != null && tag.contains("BlockEntityTag", Tag.TAG_COMPOUND)) {
            BoardScheduleData data = BoardScheduleData.loadFromTag(tag.getCompound("BlockEntityTag"));
            if (data.hasAnyRowContent()) {
                tooltip.add(Component.translatable("tooltip.station_schedule.board_saved")
                        .withStyle(ChatFormatting.GOLD));
            }
        }
    }
}
