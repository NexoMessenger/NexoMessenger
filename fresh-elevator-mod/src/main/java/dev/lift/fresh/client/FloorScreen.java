package dev.lift.fresh.client;

import dev.lift.fresh.network.LiftNetwork;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import java.util.List;

public final class FloorScreen extends Screen {
    private final List<Integer> floors;
    private int page;
    private int left, top;
    public FloorScreen(List<Integer> floors) { super(Component.literal("Выбор этажа")); this.floors = List.copyOf(floors); }
    @Override protected void init() {
        left = (width - 220) / 2; top = (height - 200) / 2;
        int begin = page * 12;
        for (int i = begin; i < Math.min(begin + 12, floors.size()); i++) {
            final int index = i, y = floors.get(i);
            int local = i - begin;
            addRenderableWidget(Button.builder(Component.literal((index + 1) + "  (Y " + y + ")"), button -> {
                LiftNetwork.CHANNEL.sendToServer(new LiftNetwork.Select(y));
                onClose();
            }).bounds(left + 12 + (local % 3) * 66, top + 50 + (local / 3) * 25, 62, 20).build());
        }
        if (page > 0) addRenderableWidget(Button.builder(Component.literal("<"), b -> { page--; rebuildWidgets(); }).bounds(left + 12, top + 156, 35, 20).build());
        if ((page + 1) * 12 < floors.size()) addRenderableWidget(Button.builder(Component.literal(">"), b -> { page++; rebuildWidgets(); }).bounds(left + 173, top + 156, 35, 20).build());
        addRenderableWidget(Button.builder(Component.literal("Закрыть"), b -> onClose()).bounds(left + 66, top + 174, 88, 20).build());
    }
    @Override public void render(GuiGraphics graphics, int mouseX, int mouseY, float partialTick) {
        renderBackground(graphics);
        graphics.fill(left, top, left + 220, top + 200, 0xff20262d);
        graphics.fill(left + 6, top + 5, left + 214, top + 39, 0xff0b304f);
        graphics.drawCenteredString(font, title, width / 2, top + 12, 0xffbceaff);
        if (floors.isEmpty()) graphics.drawCenteredString(font, Component.literal("Этажи не найдены"), width / 2, top + 83, 0xffffffff);
        super.render(graphics, mouseX, mouseY, partialTick);
    }
    @Override public boolean isPauseScreen() { return false; }
}
