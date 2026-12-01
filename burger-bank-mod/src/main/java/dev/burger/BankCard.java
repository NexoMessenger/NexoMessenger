package dev.burger;

import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;
import org.jetbrains.annotations.Nullable;
import java.util.List;
import java.util.UUID;

/** Ownership is checked against server player UUID; balance never lives in item NBT. */
public final class BankCard extends Item {
    public BankCard(Properties p) { super(p); }
    public static ItemStack issue(UUID owner) {
        ItemStack card=new ItemStack(BurgerMod.CARD.get());card.getOrCreateTag().putUUID("Owner",owner);return card;
    }
    public static boolean valid(Player player) {
        return owned(player.getMainHandItem(),player.getUUID()) || owned(player.getOffhandItem(),player.getUUID());
    }
    public static boolean owned(ItemStack stack,UUID owner) {
        return stack.is(BurgerMod.CARD.get()) && stack.hasTag() && stack.getTag().hasUUID("Owner") && stack.getTag().getUUID("Owner").equals(owner);
    }
    @Override public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tip, TooltipFlag flag) {
        tip.add(Component.translatable("tooltip.burger_bank.card").withStyle(ChatFormatting.GRAY));
    }
}
