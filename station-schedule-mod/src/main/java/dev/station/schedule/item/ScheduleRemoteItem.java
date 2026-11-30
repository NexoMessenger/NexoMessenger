package dev.station.schedule.item;

import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;
import org.jetbrains.annotations.Nullable;

import java.util.List;

/**
 * «Пульт настройки табло» — инструмент дежурного по вокзалу.
 * При нажатии ПКМ по табло открывает менюшку со строками для ввода городов и времени.
 */
public class ScheduleRemoteItem extends Item {
    public ScheduleRemoteItem(Properties properties) {
        super(properties);
    }

    @Override
    public void appendHoverText(
            ItemStack stack,
            @Nullable Level level,
            List<Component> tooltip,
            TooltipFlag flag
    ) {
        tooltip.add(Component.translatable("tooltip.station_schedule.remote_use").withStyle(ChatFormatting.GOLD));
        tooltip.add(Component.translatable("tooltip.station_schedule.remote_desc").withStyle(ChatFormatting.GRAY));
    }
}
