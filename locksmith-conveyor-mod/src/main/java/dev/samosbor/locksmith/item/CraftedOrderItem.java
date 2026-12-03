package dev.samosbor.locksmith.item;

import net.minecraft.ChatFormatting;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;
import org.jetbrains.annotations.Nullable;

import java.util.List;

public class CraftedOrderItem extends Item {
    public static final String TAG_ORDER_TYPE = "OrderType";
    public static final String TAG_TICKET_ID = "OrderTicketId";

    public CraftedOrderItem(Properties properties) {
        super(properties);
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        tooltip.add(Component.literal("Готовое изделие для сдачи в терминал")
                .withStyle(ChatFormatting.GRAY));
        tooltip.add(Component.literal("Награда по наряду: 1 изумруд")
                .withStyle(ChatFormatting.GREEN));

        CompoundTag tag = stack.getTag();
        if (tag != null && tag.contains(TAG_TICKET_ID)) {
            long ticket = tag.getLong(TAG_TICKET_ID);
            tooltip.add(Component.literal("Наряд №" + ticket)
                    .withStyle(ChatFormatting.DARK_GREEN));
        } else {
            tooltip.add(Component.literal("Образец (не привязан к наряду)")
                    .withStyle(ChatFormatting.DARK_GRAY));
        }
    }
}
