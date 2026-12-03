package dev.samosbor.locksmith.order;

import dev.samosbor.locksmith.registry.ModBlocks;
import dev.samosbor.locksmith.blockentity.ConveyorBlockEntity;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.level.Level;
import net.minecraft.core.Direction;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.ClickEvent;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.HoverEvent;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;

import java.util.List;
import java.util.Random;

/**
 * Меню цехового терминала в чате Minecraft в зелёном стиле ЭЛТ-терминала Самосбора.
 * Все действия проверяются на стороне сервера.
 */
public final class TerminalChatService {
    private static final String DIVIDER = "|=-----------------------------------------=|";
    private static final int TERMINAL_REACH_RADIUS = 10;

    private record TerminalBinding(ResourceKey<Level> dimension, BlockPos pos) {}
    private static final Map<UUID, TerminalBinding> TERMINAL_BINDINGS = new ConcurrentHashMap<>();
    public static void bindTerminal(ServerPlayer player, BlockPos pos) {
        TERMINAL_BINDINGS.put(player.getUUID(), new TerminalBinding(player.level().dimension(), pos.immutable()));
    }
    private static ConveyorBlockEntity findBoundIntake(ServerPlayer player) {
        TerminalBinding binding=TERMINAL_BINDINGS.get(player.getUUID());
        if (binding == null || !binding.dimension().equals(player.level().dimension())
                || !player.level().hasChunkAt(binding.pos()) || !player.level().getBlockState(binding.pos()).is(ModBlocks.TERMINAL.get())
                || player.distanceToSqr(binding.pos().getX()+.5,binding.pos().getY()+.5,binding.pos().getZ()+.5)>100) return null;
        ConveyorBlockEntity result=null;
        for (Direction direction : Direction.Plane.HORIZONTAL) {
            BlockPos next=binding.pos().relative(direction);
            if (player.level().hasChunkAt(next) && player.level().getBlockState(next).is(ModBlocks.INTAKE.get())
                    && player.level().getBlockEntity(next) instanceof ConveyorBlockEntity intake) {
                if (result != null) return null; // ambiguous: do not use an arbitrary machine
                result=intake;
            }
        }
        return result;
    }

    private TerminalChatService() {
    }

    public static boolean checkNearTerminal(ServerPlayer player) {
        ServerLevel level = player.serverLevel();
        BlockPos center = player.blockPosition();
        for (BlockPos pos : BlockPos.betweenClosed(
                center.offset(-TERMINAL_REACH_RADIUS, -5, -TERMINAL_REACH_RADIUS),
                center.offset(TERMINAL_REACH_RADIUS, 5, TERMINAL_REACH_RADIUS))) {
            if (level.getBlockState(pos).is(ModBlocks.TERMINAL.get())) {
                return true;
            }
        }
        sendLine(player, "Общественный терминал~  Нет сигнала", ChatFormatting.GREEN);
        sendLine(player, "Подойдите ближе к цеховому терминалу и нажмите ПКМ.", ChatFormatting.DARK_GREEN);
        return false;
    }

    public static void showHome(ServerPlayer player) {
        LocksmithSavedData saved = LocksmithSavedData.get(player.server);
        PlayerOrderState state = saved.getOrCreatePlayer(player.getUUID());
        state.ensureAndGetOffers(new Random());
        saved.setDirty();

        sendBlank(player);
        sendHeader(player, "Цех: Слесарный");
        sendLine(player, DIVIDER, ChatFormatting.GREEN);
        sendLine(player, "work: Выберите действие", ChatFormatting.GREEN);
        sendBlank(player);

        player.sendSystemMessage(button("[Доступные заказы]",
                "/locksmith_terminal list",
                "Посмотреть список доступных нарядов на производство"));
        player.sendSystemMessage(button("[Текущий заказ]",
                "/locksmith_terminal current",
                "Проверить активный заказ и его состояние"));
        player.sendSystemMessage(button("[Сдать готовое изделие]",
                "/locksmith_terminal submit",
                "Сдать готовое изделие по активному наряду и получить 1 изумруд"));
        player.sendSystemMessage(button("[Перезагрузить страницу]",
                "/locksmith_terminal home",
                "Обновить главную страницу терминала"));

        sendBlank(player);
        sendLine(player, "Добро пожаловать в Инфосеть! Смена открыта.", ChatFormatting.GREEN);
        sendLine(player, "Статус: " + describeOrderState(player, state), ChatFormatting.DARK_GREEN);
    }

    public static void showAvailableOrders(ServerPlayer player) {
        if (!checkNearTerminal(player)) {
            return;
        }
        LocksmithSavedData saved = LocksmithSavedData.get(player.server);
        PlayerOrderState state = saved.getOrCreatePlayer(player.getUUID());
        List<OrderType> offers = state.ensureAndGetOffers(new Random());
        saved.setDirty();

        sendBlank(player);
        sendLine(player, "Общественный терминал~   Наряды на производство", ChatFormatting.GREEN);
        sendLine(player, DIVIDER, ChatFormatting.GREEN);
        sendLine(player, "work: Выберите заказ (награда: 1 изумруд)", ChatFormatting.GREEN);
        sendBlank(player);

        for (OrderType offer : offers) {
            player.sendSystemMessage(button(
                    "[Выбрать: " + offer.displayName() + " — 1 изумруд]",
                    "/locksmith_terminal select " + offer.id(),
                    "Открыть карточку заказа «" + offer.displayName() + "»"
            ));
        }

        if (!state.hasActiveOrder()) {
            player.sendSystemMessage(button(
                    "[Другие наряды]",
                    "/locksmith_terminal reroll",
                    "Запросить свежий список заказов из цеховой сети"
            ));
        }
        player.sendSystemMessage(button(
                "[Назад в меню терминала]",
                "/locksmith_terminal home",
                "Вернуться на главную страницу терминала"
        ));

        sendBlank(player);
        if (state.hasActiveOrder() && state.getActiveOrder() != null) {
            sendLine(player, "У вас уже взят заказ: " + state.getActiveOrder().displayName()
                    + " (сначала завершите или проверьте его).", ChatFormatting.DARK_GREEN);
        } else {
            sendLine(player, "Нажмите мышкой в чате на строку в [скобках], чтобы выбрать заказ.", ChatFormatting.DARK_GREEN);
        }
    }

    public static void rerollOffers(ServerPlayer player) {
        if (!checkNearTerminal(player)) {
            return;
        }
        LocksmithSavedData saved = LocksmithSavedData.get(player.server);
        PlayerOrderState state = saved.getOrCreatePlayer(player.getUUID());
        if (!state.hasActiveOrder()) {
            state.regenerateOffers(new Random());
            saved.setDirty();
        }
        showAvailableOrders(player);
    }

    public static void selectOrder(ServerPlayer player, String orderId) {
        if (!checkNearTerminal(player)) {
            return;
        }
        OrderType type = OrderType.byId(orderId);
        if (type == null) {
            sendLine(player, "Общественный терминал~  Неизвестный код наряда.", ChatFormatting.GREEN);
            return;
        }

        LocksmithSavedData saved = LocksmithSavedData.get(player.server);
        PlayerOrderState state = saved.getOrCreatePlayer(player.getUUID());
        List<OrderType> offers = state.ensureAndGetOffers(new Random());
        if (!offers.contains(type)) {
            sendLine(player, "Общественный терминал~  Этот наряд уже обновился. Выберите актуальный заказ:", ChatFormatting.GREEN);
            showAvailableOrders(player);
            return;
        }

        state.setSelectedOrder(type);
        saved.setDirty();

        sendBlank(player);
        sendLine(player, "Общественный терминал~   Карточка наряда", ChatFormatting.GREEN);
        sendLine(player, DIVIDER, ChatFormatting.GREEN);
        sendLine(player, "Изделие: " + type.displayName(), ChatFormatting.GREEN);
        if (state.hasActiveOrder() && state.getActiveOrder() != null) {
            sendLine(player, "Состояние: Заблокировано (уже в работе «"
                    + state.getActiveOrder().displayName() + "»)", ChatFormatting.GREEN);
        } else {
            sendLine(player, "Состояние: Свободен (можно взять в работу)", ChatFormatting.GREEN);
        }
        sendLine(player, "Награда: 1 изумруд", ChatFormatting.GREEN);
        sendLine(player, "Материалы: Выдаются бесплатно на слесарном станке", ChatFormatting.DARK_GREEN);
        sendBlank(player);

        if (!state.hasActiveOrder()) {
            player.sendSystemMessage(button(
                    "[Взять заказ]",
                    "/locksmith_terminal take " + type.id(),
                    "Принять наряд на изготовление «" + type.displayName() + "»"
            ));
        } else {
            player.sendSystemMessage(button(
                    "[Перейти к текущему заказу]",
                    "/locksmith_terminal current",
                    "Посмотреть ваш активный заказ"
            ));
        }
        player.sendSystemMessage(button(
                "[Другие доступные заказы]",
                "/locksmith_terminal list",
                "Вернуться к списку доступных заказов"
        ));
        player.sendSystemMessage(button(
                "[На главную страницу]",
                "/locksmith_terminal home",
                "Вернуться на главную страницу терминала"
        ));
    }

    public static void takeOrder(ServerPlayer player, String orderId) {
        if (!checkNearTerminal(player)) {
            return;
        }
        OrderType type = OrderType.byId(orderId);
        if (type == null) {
            sendLine(player, "Общественный терминал~  Неизвестный наряд.", ChatFormatting.GREEN);
            return;
        }

        LocksmithSavedData saved = LocksmithSavedData.get(player.server);
        PlayerOrderState state = saved.getOrCreatePlayer(player.getUUID());
        if (state.hasActiveOrder() && state.getActiveOrder() != null) {
            sendBlank(player);
            sendLine(player, "Общественный терминал~  У вас уже есть активный заказ: "
                    + state.getActiveOrder().displayName() + "!", ChatFormatting.GREEN);
            sendLine(player, "Сначала изготовьте и сдайте его (или откройте текущий заказ).", ChatFormatting.DARK_GREEN);
            player.sendSystemMessage(button("[Текущий заказ]", "/locksmith_terminal current", "Открыть активный заказ"));
            return;
        }

        List<OrderType> offers = state.ensureAndGetOffers(new Random());
        if (!offers.contains(type)) {
            sendLine(player, "Общественный терминал~  Список нарядов обновился, выберите заказ заново:", ChatFormatting.GREEN);
            showAvailableOrders(player);
            return;
        }

        long ticketId = saved.issueNextTicketId();
        if (!state.takeOrder(type, ticketId, new Random())) {
            sendLine(player, "Общественный терминал~  Не удалось оформить наряд.", ChatFormatting.GREEN);
            return;
        }
        saved.setDirty();

        sendBlank(player);
        sendLine(player, "Общественный терминал~   Наряд №" + ticketId + " принят!", ChatFormatting.GREEN);
        sendLine(player, DIVIDER, ChatFormatting.GREEN);
        sendLine(player, "Изделие: " + type.displayName(), ChatFormatting.GREEN);
        sendLine(player, "Состояние: В работе (изготовьте на слесарном станке)", ChatFormatting.GREEN);
        sendLine(player, "Награда: 1 изумруд", ChatFormatting.GREEN);
        sendBlank(player);
        sendLine(player, "Подойдите к слесарному станку, нажмите ПКМ и запустите изготовление (7 сек).", ChatFormatting.DARK_GREEN);
        player.sendSystemMessage(button("[Текущий заказ]", "/locksmith_terminal current", "Проверить текущий заказ"));
        player.sendSystemMessage(button("[На главную страницу]", "/locksmith_terminal home", "Открыть главное меню"));
    }

    public static void showCurrentOrder(ServerPlayer player) {
        if (!checkNearTerminal(player)) {
            return;
        }
        LocksmithSavedData saved = LocksmithSavedData.get(player.server);
        PlayerOrderState state = saved.getOrCreatePlayer(player.getUUID());

        sendBlank(player);
        sendLine(player, "Общественный терминал~   Активный наряд", ChatFormatting.GREEN);
        sendLine(player, DIVIDER, ChatFormatting.GREEN);

        if (!state.hasActiveOrder() || state.getActiveOrder() == null) {
            sendLine(player, "Изделие: Нет активного заказа", ChatFormatting.GREEN);
            sendLine(player, "Состояние: Ожидание выбора наряда", ChatFormatting.GREEN);
            sendLine(player, "Награда: 1 изумруд за заказ", ChatFormatting.GREEN);
            sendBlank(player);
            player.sendSystemMessage(button("[Доступные заказы]", "/locksmith_terminal list", "Выбрать новый заказ"));
            player.sendSystemMessage(button("[На главную страницу]", "/locksmith_terminal home", "Открыть главное меню"));
            return;
        }

        OrderType active = state.getActiveOrder();
        long ticketId = state.getActiveTicketId();
        boolean hasItemInInv = findMatchingProductSlot(player.getInventory(), active, ticketId) != null;

        sendLine(player, "Наряд №" + ticketId + " | Изделие: " + active.displayName(), ChatFormatting.GREEN);
        if (hasItemInInv) {
            sendLine(player, "Состояние: Готово к сдаче (изделие у вас в инвентаре)", ChatFormatting.GREEN);
        } else if (state.isCraftedForActiveTicket()) {
            sendLine(player, "Состояние: Изготовлено (заберите готовое изделие из ячейки станка)", ChatFormatting.GREEN);
        } else {
            sendLine(player, "Состояние: В работе (изготовьте на слесарном станке)", ChatFormatting.GREEN);
        }
        sendLine(player, "Награда: 1 изумруд", ChatFormatting.GREEN);
        sendBlank(player);

        player.sendSystemMessage(button("[Сдать готовое изделие]",
                "/locksmith_terminal submit",
                "Сдать «" + active.displayName() + "» и получить 1 изумруд"));
        player.sendSystemMessage(button("[Перезагрузить страницу]",
                "/locksmith_terminal current",
                "Обновить состояние текущего заказа"));
        player.sendSystemMessage(button("[Отменить наряд без оплаты]",
                "/locksmith_terminal cancel",
                "Сбросить текущий заказ без награды (если потеряли предмет)"));
        player.sendSystemMessage(button("[На главную страницу]",
                "/locksmith_terminal home",
                "Вернуться на главную страницу терминала"));
    }

    public static void submitOrder(ServerPlayer player) {
        if (!checkNearTerminal(player)) {
            return;
        }
        LocksmithSavedData saved = LocksmithSavedData.get(player.server);
        PlayerOrderState state = saved.getOrCreatePlayer(player.getUUID());

        if (!state.hasActiveOrder() || state.getActiveOrder() == null) {
            sendBlank(player);
            sendLine(player, "Общественный терминал~   Сдача изделия", ChatFormatting.GREEN);
            sendLine(player, DIVIDER, ChatFormatting.GREEN);
            sendLine(player, "У вас нет активного заказа. Награда не выдана.", ChatFormatting.GREEN);
            player.sendSystemMessage(button("[Доступные заказы]", "/locksmith_terminal list", "Выбрать и взять новый заказ"));
            return;
        }

        OrderType active = state.getActiveOrder();
        long ticketId = state.getActiveTicketId();
        Inventory inv = player.getInventory();
        FoundSlot found = findMatchingProductSlot(inv, active, ticketId);

        if (found == null) {
            sendBlank(player);
            sendLine(player, "Общественный терминал~   Проверка сдачи", ChatFormatting.GREEN);
            sendLine(player, DIVIDER, ChatFormatting.GREEN);
            sendLine(player, "Нужного готового изделия «" + active.displayName()
                    + "» (Наряд №" + ticketId + ") нет в вашем инвентаре!", ChatFormatting.GREEN);
            if (state.isCraftedForActiveTicket()) {
                sendLine(player, "Проверьте правую ячейку выдачи внутри слесарного станка.", ChatFormatting.DARK_GREEN);
            } else {
                sendLine(player, "Подойдите к слесарному станку, изготовьте изделие и вернитесь к терминалу.", ChatFormatting.DARK_GREEN);
            }
            sendLine(player, "Изумруд без готового изделия не выдаётся.", ChatFormatting.DARK_GREEN);
            player.sendSystemMessage(button("[Текущий заказ]", "/locksmith_terminal current", "Проверить текущий заказ"));
            return;
        }

        // Проверяем наличие места в основном инвентаре под 1 изумруд ДО изъятия предмета и завершения заказа!
        // Если изделие лежит во второй руке (offhand), а все 36 слотов инвентаря заняты другими предметами,
        // мы НЕ забираем изделие и НЕ теряем награду, а просим освободить слот.
        int emeraldTargetSlot = findSlotForEmeraldReward(inv, found);
        if (emeraldTargetSlot < 0) {
            sendBlank(player);
            sendLine(player, "Общественный терминал~   Инвентарь переполнен!", ChatFormatting.GREEN);
            sendLine(player, DIVIDER, ChatFormatting.GREEN);
            sendLine(player, "В вашем инвентаре нет свободного места для получения 1 изумруда.", ChatFormatting.GREEN);
            sendLine(player, "Освободите хотя бы одну ячейку инвентаря и нажмите [Сдать готовое изделие] снова.", ChatFormatting.DARK_GREEN);
            player.sendSystemMessage(button("[Сдать готовое изделие]", "/locksmith_terminal submit", "Повторить сдачу заказа"));
            return;
        }

        ConveyorBlockEntity intake = findBoundIntake(player);
        if (intake == null) {
            sendLine(player, "Рядом с выбранным терминалом нужен ровно один приёмный блок. Нажмите ПКМ по терминалу ещё раз.", ChatFormatting.RED);
            return;
        }
        if (!intake.isEmpty()) {
            sendLine(player, "Приёмник занят: дождитесь, пока коробка уедет. Изделие осталось у вас.", ChatFormatting.RED);
            return;
        }
        ItemStack product = (found.offhand ? inv.offhand.get(0) : inv.items.get(found.index)).copy();
        product.setCount(1);
        // All checks happen on the server thread. Roll back the queue if the
        // order unexpectedly cannot be completed; no speculative item removal.
        if (!intake.accept(product)) {
            sendLine(player, "Приёмник занят. Изделие осталось у вас.", ChatFormatting.RED);
            return;
        }
        if (!state.completeActiveOrder(ticketId, new Random())) {
            intake.revokeAccepted();
            return;
        }
        if (found.offhand) inv.offhand.get(0).shrink(1);
        else inv.items.get(found.index).shrink(1);
        saved.setDirty();

        ItemStack reward = new ItemStack(Items.EMERALD, 1);
        ItemStack targetCurrent = inv.items.get(emeraldTargetSlot);
        if (targetCurrent.isEmpty()) {
            inv.items.set(emeraldTargetSlot, reward);
        } else {
            targetCurrent.grow(1);
        }
        inv.setChanged();
        player.containerMenu.broadcastChanges();

        sendBlank(player);
        sendLine(player, "Общественный терминал~   Наряд №" + ticketId + " выполнен!", ChatFormatting.GREEN);
        sendLine(player, DIVIDER, ChatFormatting.GREEN);
        sendLine(player, "Изделие принято, коробка направлена на склад: " + active.displayName(), ChatFormatting.GREEN);
        sendLine(player, "Выплачена зарплата: 1 изумруд (добавлен в инвентарь)", ChatFormatting.GREEN);
        sendLine(player, "Всего выполнено заказов за всё время: " + state.getCompletedCount(), ChatFormatting.DARK_GREEN);
        sendBlank(player);
        sendLine(player, "Можете сразу взять следующий заказ:", ChatFormatting.GREEN);
        player.sendSystemMessage(button("[Доступные заказы]", "/locksmith_terminal list", "Выбрать следующий заказ"));
        player.sendSystemMessage(button("[На главную страницу]", "/locksmith_terminal home", "Открыть главное меню"));
    }

    public static void cancelOrder(ServerPlayer player) {
        if (!checkNearTerminal(player)) {
            return;
        }
        LocksmithSavedData saved = LocksmithSavedData.get(player.server);
        PlayerOrderState state = saved.getOrCreatePlayer(player.getUUID());
        if (!state.hasActiveOrder() || state.getActiveOrder() == null) {
            showHome(player);
            return;
        }
        String cancelledName = state.getActiveOrder().displayName();
        state.cancelActiveOrder(new Random());
        saved.setDirty();

        sendBlank(player);
        sendLine(player, "Общественный терминал~   Наряд отменён", ChatFormatting.GREEN);
        sendLine(player, DIVIDER, ChatFormatting.GREEN);
        sendLine(player, "Заказ «" + cancelledName + "» снят без выплаты награды.", ChatFormatting.GREEN);
        player.sendSystemMessage(button("[Доступные заказы]", "/locksmith_terminal list", "Выбрать новый заказ"));
        player.sendSystemMessage(button("[На главную страницу]", "/locksmith_terminal home", "Открыть главное меню"));
    }

    private static void sendHeader(ServerPlayer player, String section) {
        int emeralds = countEmeralds(player.getInventory());
        LocksmithSavedData saved = LocksmithSavedData.get(player.server);
        int done = saved.getOrCreatePlayer(player.getUUID()).getCompletedCount();

        sendLine(player, "Общественный терминал~   " + section, ChatFormatting.GREEN);
        sendLine(player, "Пользователь: " + player.getGameProfile().getName()
                + "   Изумруды: " + emeralds
                + "   Сдано: " + done, ChatFormatting.GREEN);
    }

    private static String describeOrderState(ServerPlayer player, PlayerOrderState state) {
        if (!state.hasActiveOrder() || state.getActiveOrder() == null) {
            return "Нет активного заказа";
        }
        OrderType active = state.getActiveOrder();
        boolean inInv = findMatchingProductSlot(player.getInventory(), active, state.getActiveTicketId()) != null;
        if (inInv) {
            return active.displayName() + " — готово к сдаче (1 изумруд)";
        }
        if (state.isCraftedForActiveTicket()) {
            return active.displayName() + " — готово на станке, заберите изделие";
        }
        return active.displayName() + " — в работе (изготовьте на станке)";
    }

    private static int countEmeralds(Inventory inv) {
        int total = 0;
        for (ItemStack s : inv.items) {
            if (s.is(Items.EMERALD)) {
                total += s.getCount();
            }
        }
        for (ItemStack s : inv.offhand) {
            if (s.is(Items.EMERALD)) {
                total += s.getCount();
            }
        }
        return total;
    }

    private record FoundSlot(boolean offhand, int index) {
    }

    private static FoundSlot findMatchingProductSlot(Inventory inv, OrderType type, long ticketId) {
        for (int i = 0; i < inv.items.size(); i++) {
            if (type.matchesTicketStack(inv.items.get(i), ticketId)) {
                return new FoundSlot(false, i);
            }
        }
        if (!inv.offhand.isEmpty() && type.matchesTicketStack(inv.offhand.get(0), ticketId)) {
            return new FoundSlot(true, 0);
        }
        return null;
    }

    /**
     * Находит слот (0..35) для гарантированной выдачи ровно 1 изумруда.
     * Сначала ищет неполную стопку обычных изумрудов, затем пустой слот,
     * а если все 36 слотов заняты, но само сдаваемое изделие (1 шт.) лежит в слоте 0..35 —
     * использует освобождающийся слот этого изделия.
     * Если изделие во второй руке, а все 36 слотов забиты до отказа — возвращает -1 (инвентарь полон!).
     */
    private static int findSlotForEmeraldReward(Inventory inv, FoundSlot productSlot) {
        for (int i = 0; i < inv.items.size(); i++) {
            ItemStack s = inv.items.get(i);
            if (s.is(Items.EMERALD) && !s.hasTag() && s.getCount() < s.getMaxStackSize()) {
                return i;
            }
        }
        for (int i = 0; i < inv.items.size(); i++) {
            if (inv.items.get(i).isEmpty()) {
                return i;
            }
        }
        if (!productSlot.offhand && inv.items.get(productSlot.index).getCount() == 1) {
            return productSlot.index;
        }
        return -1;
    }

    private static MutableComponent button(String label, String command, String hoverText) {
        return Component.literal(label).withStyle(style -> style
                .withColor(ChatFormatting.GREEN)
                .withClickEvent(new ClickEvent(ClickEvent.Action.RUN_COMMAND, command))
                .withHoverEvent(new HoverEvent(HoverEvent.Action.SHOW_TEXT,
                        Component.literal(hoverText).withStyle(ChatFormatting.GREEN))));
    }

    private static void sendLine(ServerPlayer player, String text, ChatFormatting color) {
        player.sendSystemMessage(Component.literal(text).withStyle(color));
    }

    private static void sendBlank(ServerPlayer player) {
        player.sendSystemMessage(Component.literal(""));
    }
}
