package dev.burger.data;

import dev.burger.BurgerMod;
import net.minecraft.world.item.Item;
import java.util.function.Supplier;

public enum Stock {
    BURGER(BurgerMod.BURGER,4), FRIES(BurgerMod.FRIES,2), DRINK(BurgerMod.DRINK,2);
    private final Supplier<? extends Item> item;
    private final int price;
    Stock(Supplier<? extends Item> item,int price) {this.item=item;this.price=price;}
    public Item item() {return item.get();} public int price() {return price;}
    public static Stock byIndex(int index) {return index>=0&&index<values().length?values()[index]:null;}
}
