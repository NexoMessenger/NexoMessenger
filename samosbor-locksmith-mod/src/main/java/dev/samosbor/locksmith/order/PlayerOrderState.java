package dev.samosbor.locksmith.order;

import org.jetbrains.annotations.Nullable;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.Random;

/**
 * Состояние заказов одного игрока.
 * Обеспечивает:
 * - бесконечную генерацию разнообразных заказов без постоянного повторения одного и того же;
 * - ровно один активный заказ одновременно;
 * - защиту от повторного изготовления и повторного получения награды за один и тот же наряд;
 * - полное сохранение состояния между перезаходами в мир.
 */
public class PlayerOrderState {
    public static final int OFFER_COUNT = 3;

    private final List<String> availableOffers = new ArrayList<>();
    private String selectedOrderId = "";
    private String activeOrderId = "";
    private long activeTicketId = 0L;
    private boolean craftedForActiveTicket = false;
    private String lastCompletedOrderId = "";
    private int completedCount = 0;

    public PlayerOrderState() {
    }

    public List<OrderType> ensureAndGetOffers(Random random) {
        List<OrderType> resolved = new ArrayList<>();
        for (String id : availableOffers) {
            OrderType t = OrderType.byId(id);
            if (t != null && !resolved.contains(t)) {
                resolved.add(t);
            }
        }
        if (resolved.size() < Math.min(OFFER_COUNT, OrderType.all().size())) {
            regenerateOffers(random);
            resolved.clear();
            for (String id : availableOffers) {
                OrderType t = OrderType.byId(id);
                if (t != null) {
                    resolved.add(t);
                }
            }
        }
        return Collections.unmodifiableList(resolved);
    }

    public void regenerateOffers(Random random) {
        List<OrderType> pool = new ArrayList<>(OrderType.all());
        Collections.shuffle(pool, random);

        // Чтобы заказы не повторялись одинаково подряд, не ставим только что сданный предмет первым,
        // а из пула 5 предметов отдаём приоритет новым вариантам.
        OrderType lastDone = OrderType.byId(lastCompletedOrderId);
        if (lastDone != null && pool.size() > OFFER_COUNT) {
            pool.remove(lastDone);
            Collections.shuffle(pool, random);
            // Иногда добавляем в конец, но первые варианты всегда свежие
            pool.add(lastDone);
        }

        List<String> prev = new ArrayList<>(availableOffers);
        availableOffers.clear();
        int count = Math.min(OFFER_COUNT, pool.size());
        for (int i = 0; i < count; i++) {
            availableOffers.add(pool.get(i).id());
        }

        // Если случайно выпал абсолютно тот же порядок 3 заказов, сдвигаем из оставшихся
        if (availableOffers.equals(prev) && pool.size() > count) {
            availableOffers.set(0, pool.get(count).id());
        }
    }

    public boolean hasActiveOrder() {
        return OrderType.byId(activeOrderId) != null && activeTicketId > 0L;
    }

    @Nullable
    public OrderType getActiveOrder() {
        return OrderType.byId(activeOrderId);
    }

    public long getActiveTicketId() {
        return activeTicketId;
    }

    public boolean isCraftedForActiveTicket() {
        return craftedForActiveTicket;
    }

    public void setCraftedForActiveTicket(boolean crafted) {
        this.craftedForActiveTicket = crafted;
    }

    @Nullable
    public OrderType getSelectedOrder() {
        return OrderType.byId(selectedOrderId);
    }

    public void setSelectedOrder(@Nullable OrderType type) {
        this.selectedOrderId = type == null ? "" : type.id();
    }

    public int getCompletedCount() {
        return completedCount;
    }

    public String getLastCompletedOrderId() {
        return lastCompletedOrderId;
    }

    public List<String> getRawAvailableOffers() {
        return Collections.unmodifiableList(availableOffers);
    }

    public void setRawState(List<String> offers,
                            String selectedOrderId,
                            String activeOrderId,
                            long activeTicketId,
                            boolean craftedForActiveTicket,
                            String lastCompletedOrderId,
                            int completedCount) {
        this.availableOffers.clear();
        if (offers != null) {
            this.availableOffers.addAll(offers);
        }
        this.selectedOrderId = Objects.requireNonNullElse(selectedOrderId, "");
        this.activeOrderId = Objects.requireNonNullElse(activeOrderId, "");
        this.activeTicketId = activeTicketId;
        this.craftedForActiveTicket = craftedForActiveTicket;
        this.lastCompletedOrderId = Objects.requireNonNullElse(lastCompletedOrderId, "");
        this.completedCount = Math.max(0, completedCount);
    }

    public boolean takeOrder(OrderType type, long newTicketId, Random random) {
        if (type == null || newTicketId <= 0L || hasActiveOrder()) {
            return false;
        }
        ensureAndGetOffers(random);
        if (!availableOffers.contains(type.id())) {
            return false;
        }
        this.activeOrderId = type.id();
        this.activeTicketId = newTicketId;
        this.craftedForActiveTicket = false;
        this.selectedOrderId = "";
        return true;
    }

    public boolean completeActiveOrder(long submittedTicketId, Random random) {
        if (!hasActiveOrder() || this.activeTicketId != submittedTicketId) {
            return false;
        }
        this.lastCompletedOrderId = this.activeOrderId;
        this.completedCount++;
        this.activeOrderId = "";
        this.activeTicketId = 0L;
        this.craftedForActiveTicket = false;
        this.selectedOrderId = "";
        regenerateOffers(random);
        return true;
    }

    public boolean cancelActiveOrder(Random random) {
        if (!hasActiveOrder()) {
            return false;
        }
        this.lastCompletedOrderId = this.activeOrderId;
        this.activeOrderId = "";
        this.activeTicketId = 0L;
        this.craftedForActiveTicket = false;
        this.selectedOrderId = "";
        regenerateOffers(random);
        return true;
    }
}
