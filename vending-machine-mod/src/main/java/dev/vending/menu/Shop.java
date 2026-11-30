package dev.vending.menu;

import dev.vending.VendingMod;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import java.util.function.Supplier;

/** The catalogue and payment are authoritative on the server. Stock is unlimited. */
public enum Shop {
    CHIPS(VendingMod.CHIPS, 1), BAR(VendingMod.BAR, 2), COOKIE(VendingMod.COOKIE, 2),
    LEMON(VendingMod.LEMON, 2), BERRY(VendingMod.BERRY, 3);
    private final Supplier<? extends Item> item;
    private final int price;
    Shop(Supplier<? extends Item> item, int price) { this.item = item; this.price = price; }
    public Item item() { return item.get(); }
    public int price() { return price; }
    public static Shop fromIndex(int index) { return index >= 0 && index < values().length ? values()[index] : null; }
    public enum Result { SUCCESS, NO_MONEY, NO_SPACE }
    public Result buy(Player player) {
        Inventory inventory = player.getInventory();
        int emeralds = 0;
        for (ItemStack stack : inventory.items) if (stack.is(Items.EMERALD)) emeralds += stack.getCount();
        if (emeralds < price) return Result.NO_MONEY;
        // Determine an exact destination before removing any payment; no partial transactions.
        ItemStack output = new ItemStack(item());
        int destination = -1;
        for (int i = 0; i < inventory.items.size(); i++) {
            ItemStack stack = inventory.items.get(i);
            if (!stack.isEmpty() && ItemStack.isSameItemSameTags(stack, output) && stack.getCount() < Math.min(stack.getMaxStackSize(), inventory.getMaxStackSize())) { destination = i; break; }
        }
        if (destination < 0) for (int i = 0; i < inventory.items.size(); i++) if (inventory.items.get(i).isEmpty()) { destination = i; break; }
        if (destination < 0) return Result.NO_SPACE;
        int remaining = price;
        for (ItemStack stack : inventory.items) {
            if (stack.is(Items.EMERALD)) { int taken = Math.min(remaining, stack.getCount()); stack.shrink(taken); remaining -= taken; if (remaining == 0) break; }
        }
        ItemStack slot = inventory.items.get(destination);
        if (slot.isEmpty()) inventory.items.set(destination, output); else slot.grow(1);
        inventory.setChanged();
        return Result.SUCCESS;
    }
}
