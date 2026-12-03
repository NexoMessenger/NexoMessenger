package dev.samosbor.locksmith.command;

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.StringArgumentType;
import dev.samosbor.locksmith.order.TerminalChatService;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.server.level.ServerPlayer;

/**
 * Внутренняя команда для нажимаемых кнопок меню терминала в чате.
 * Разрешена без читов (уровень прав 0), но сервер обязательно проверяет,
 * что игрок действительно стоит рядом с блоком цехового терминала.
 */
public final class TerminalCommand {
    private TerminalCommand() {
    }

    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal("locksmith_terminal")
                .requires(source -> source.getEntity() instanceof ServerPlayer)
                .then(Commands.literal("home").executes(ctx -> {
                    ServerPlayer player = ctx.getSource().getPlayerOrException();
                    if (TerminalChatService.checkNearTerminal(player)) {
                        TerminalChatService.showHome(player);
                    }
                    return 1;
                }))
                .then(Commands.literal("list").executes(ctx -> {
                    ServerPlayer player = ctx.getSource().getPlayerOrException();
                    TerminalChatService.showAvailableOrders(player);
                    return 1;
                }))
                .then(Commands.literal("reroll").executes(ctx -> {
                    ServerPlayer player = ctx.getSource().getPlayerOrException();
                    TerminalChatService.rerollOffers(player);
                    return 1;
                }))
                .then(Commands.literal("select")
                        .then(Commands.argument("orderId", StringArgumentType.word()).executes(ctx -> {
                            ServerPlayer player = ctx.getSource().getPlayerOrException();
                            String orderId = StringArgumentType.getString(ctx, "orderId");
                            TerminalChatService.selectOrder(player, orderId);
                            return 1;
                        })))
                .then(Commands.literal("take")
                        .then(Commands.argument("orderId", StringArgumentType.word()).executes(ctx -> {
                            ServerPlayer player = ctx.getSource().getPlayerOrException();
                            String orderId = StringArgumentType.getString(ctx, "orderId");
                            TerminalChatService.takeOrder(player, orderId);
                            return 1;
                        })))
                .then(Commands.literal("current").executes(ctx -> {
                    ServerPlayer player = ctx.getSource().getPlayerOrException();
                    TerminalChatService.showCurrentOrder(player);
                    return 1;
                }))
                .then(Commands.literal("submit").executes(ctx -> {
                    ServerPlayer player = ctx.getSource().getPlayerOrException();
                    TerminalChatService.submitOrder(player);
                    return 1;
                }))
                .then(Commands.literal("cancel").executes(ctx -> {
                    ServerPlayer player = ctx.getSource().getPlayerOrException();
                    TerminalChatService.cancelOrder(player);
                    return 1;
                }))
        );
    }
}
