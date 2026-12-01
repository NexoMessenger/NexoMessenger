package dev.burger.data;

import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;

/** All methods use the 36 normal inventory slots; called on the server thread. */
public final class InventoryOps {
    private InventoryOps() {}
    public static int count(Inventory inv,Item item) {int count=0;for(ItemStack s:inv.items) if(s.is(item)) count+=s.getCount(); return count;}
    public static boolean room(Inventory inv,ItemStack stack,int amount) {
        int available=0;
        for(ItemStack s:inv.items) {
            if(s.isEmpty()) available+=Math.min(stack.getMaxStackSize(),inv.getMaxStackSize());
            else if(ItemStack.isSameItemSameTags(s,stack)) available+=Math.max(0,Math.min(s.getMaxStackSize(),inv.getMaxStackSize())-s.getCount());
            if(available>=amount)return true;
        }
        return false;
    }
    public static void remove(Inventory inv,Item item,int amount) {
        if(count(inv,item)<amount)throw new IllegalArgumentException("insufficient items");
        for(ItemStack s:inv.items)if(s.is(item)) {int n=Math.min(amount,s.getCount());s.shrink(n);amount-=n;if(amount==0)break;}
        inv.setChanged();
    }
    public static void give(Inventory inv,ItemStack stack,int amount) {
        if(!room(inv,stack,amount))throw new IllegalArgumentException("not enough space");
        for(int pass=0;pass<2&&amount>0;pass++)for(int i=0;i<inv.items.size()&&amount>0;i++) {
            ItemStack current=inv.items.get(i);
            if(pass==0 && !current.isEmpty() && ItemStack.isSameItemSameTags(current,stack)) {
                int n=Math.min(amount,Math.max(0,Math.min(current.getMaxStackSize(),inv.getMaxStackSize())-current.getCount()));current.grow(n);amount-=n;
            } else if(pass==1&&current.isEmpty()) {
                int n=Math.min(amount,Math.min(stack.getMaxStackSize(),inv.getMaxStackSize()));ItemStack copy=stack.copy();copy.setCount(n);inv.items.set(i,copy);amount-=n;
            }
        }
        inv.setChanged();
    }
}
