package dev.samosbor.locksmith.order;

import dev.samosbor.locksmith.item.CraftedOrderItem;
import dev.samosbor.locksmith.registry.ModItems;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import org.jetbrains.annotations.Nullable;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.function.Supplier;

/**
 * Каталог слесарных изделий.
 * Чтобы в будущем добавить новые заказы (вентиль, шкаф, полка, ящик, дверь, щиток и т.д.),
 * достаточно зарегистрировать предмет в ModItems и добавить одну строку в этот перечень.
 */
public enum OrderType {
    RADIATOR("radiator", "Батарея отопления", () -> ModItems.RADIATOR.get()),
    LAMP("lamp", "Лампа освещения", () -> ModItems.LAMP.get()),
    TOILET("toilet", "Унитаз", () -> ModItems.TOILET.get()),
    PIPE("pipe", "Водопроводная труба", () -> ModItems.PIPE.get()),
    CHAIR("chair", "Рабочий стул", () -> ModItems.CHAIR.get());

    private static final List<OrderType> ALL = Collections.unmodifiableList(Arrays.asList(values()));

    private final String id;
    private final String displayName;
    private final Supplier<Item> itemSupplier;

    OrderType(String id, String displayName, Supplier<Item> itemSupplier) {
        this.id = id;
        this.displayName = displayName;
        this.itemSupplier = itemSupplier;
    }

    public String id() {
        return id;
    }

    public String displayName() {
        return displayName;
    }

    public Item item() {
        return itemSupplier.get();
    }

    public static List<OrderType> all() {
        return ALL;
    }

    @Nullable
    public static OrderType byId(@Nullable String id) {
        if (id == null || id.isEmpty()) {
            return null;
        }
        for (OrderType type : ALL) {
            if (type.id.equals(id)) {
                return type;
            }
        }
        return null;
    }

    @Nullable
    public static OrderType byIndex(int index) {
        if (index < 0 || index >= ALL.size()) {
            return null;
        }
        return ALL.get(index);
    }

    public ItemStack createCraftedStack(long ticketId) {
        ItemStack stack = new ItemStack(item(), 1);
        CompoundTag tag = stack.getOrCreateTag();
        tag.putString(CraftedOrderItem.TAG_ORDER_TYPE, id);
        tag.putLong(CraftedOrderItem.TAG_TICKET_ID, ticketId);
        return stack;
    }

    public boolean matchesTicketStack(ItemStack stack, long expectedTicketId) {
        if (stack.isEmpty() || !stack.is(item()) || expectedTicketId <= 0L) {
            return false;
        }
        CompoundTag tag = stack.getTag();
        if (tag == null) {
            return false;
        }
        return id.equals(tag.getString(CraftedOrderItem.TAG_ORDER_TYPE))
                && tag.getLong(CraftedOrderItem.TAG_TICKET_ID) == expectedTicketId;
    }
}
