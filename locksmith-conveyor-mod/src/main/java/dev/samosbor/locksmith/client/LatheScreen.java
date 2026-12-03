package dev.samosbor.locksmith.client;

import dev.samosbor.locksmith.SamosborLocksmithMod;
import dev.samosbor.locksmith.menu.LatheMenu;
import dev.samosbor.locksmith.order.OrderType;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.AbstractButton;
import net.minecraft.client.gui.narration.NarrationElementOutput;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.client.sounds.SoundManager;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.item.ItemStack;

import java.util.Locale;

public class LatheScreen extends AbstractContainerScreen<LatheMenu> {
    private static final ResourceLocation GUI_TEXTURE =
            new ResourceLocation(SamosborLocksmithMod.MODID, "textures/gui/lathe_gui.png");

    private SilentStartButton startButton;

    public LatheScreen(LatheMenu menu, Inventory playerInventory, Component title) {
        super(menu, playerInventory, title);
        this.imageWidth = 176;
        this.imageHeight = 174;
        this.titleLabelX = 8;
        this.titleLabelY = 6;
        this.inventoryLabelX = 8;
        this.inventoryLabelY = 81;
    }

    @Override
    protected void init() {
        super.init();
        this.startButton = new SilentStartButton(
                this.leftPos + 38,
                this.topPos + 58,
                96,
                16,
                Component.literal("Изготовить (7 с)"),
                () -> {
                    if (this.minecraft != null && this.minecraft.gameMode != null) {
                        this.minecraft.gameMode.handleInventoryButtonClick(this.menu.containerId, 0);
                    }
                }
        );
        this.addRenderableWidget(this.startButton);
        updateButtonState();
    }

    @Override
    protected void containerTick() {
        super.containerTick();
        updateButtonState();
    }

    private void updateButtonState() {
        if (this.startButton == null) {
            return;
        }
        int uiState = this.menu.getUiState();
        this.startButton.active = (uiState == LatheMenu.UI_READY);

        if (uiState == LatheMenu.UI_WORKING) {
            int remainingTicks = Math.max(0, this.menu.getMaxProgress() - this.menu.getProgress());
            double sec = remainingTicks / 20.0D;
            this.startButton.setMessage(Component.literal(
                    String.format(Locale.ROOT, "Работа: %.1f с", sec)));
        } else if (uiState == LatheMenu.UI_TAKE_OUTPUT) {
            this.startButton.setMessage(Component.literal("Заберите справа"));
        } else if (uiState == LatheMenu.UI_ALREADY_CRAFTED) {
            this.startButton.setMessage(Component.literal("Уже выпущено"));
        } else if (uiState == LatheMenu.UI_NO_ORDER) {
            this.startButton.setMessage(Component.literal("Нет наряда"));
        } else {
            this.startButton.setMessage(Component.literal("Изготовить (7 с)"));
        }
    }

    @Override
    protected void renderBg(GuiGraphics guiGraphics, float partialTick, int mouseX, int mouseY) {
        guiGraphics.blit(GUI_TEXTURE, this.leftPos, this.topPos, 0, 0, this.imageWidth, this.imageHeight);

        // Полоска выполнения (из нижней части GUI-листа 0,180 размером до 94x8)
        int barFill = this.menu.getScaledProgress(94);
        if (barFill > 0) {
            guiGraphics.blit(GUI_TEXTURE, this.leftPos + 39, this.topPos + 47, 0, 180, barFill, 8);
        }

        // Иконка заказанного изделия и статус на тёмном табло станка
        OrderType order = this.menu.getDisplayedOrder();
        if (order != null) {
            ItemStack preview = new ItemStack(order.item());
            guiGraphics.renderItem(preview, this.leftPos + 14, this.topPos + 24);
        }
    }

    @Override
    protected void renderLabels(GuiGraphics guiGraphics, int mouseX, int mouseY) {
        guiGraphics.drawString(this.font, this.title, this.titleLabelX, this.titleLabelY, 0x222822, false);
        guiGraphics.drawString(this.font, Component.literal("Инвентарь"), this.inventoryLabelX, this.inventoryLabelY, 0x222822, false);

        OrderType order = this.menu.getDisplayedOrder();
        int uiState = this.menu.getUiState();

        String topLine;
        String subLine;
        int topColor = 0x55FF55;
        int subColor = 0x9AD89E;

        if (order != null) {
            topLine = order.displayName();
            subLine = switch (uiState) {
                case LatheMenu.UI_WORKING -> "Идёт обточка детали...";
                case LatheMenu.UI_TAKE_OUTPUT -> "Готово! Заберите справа";
                case LatheMenu.UI_ALREADY_CRAFTED -> "Сдайте в терминал цеха";
                default -> "Сырьё: бесплатно от цеха";
            };
        } else if (uiState == LatheMenu.UI_TAKE_OUTPUT) {
            topLine = "Изделие готово";
            subLine = "Заберите деталь справа ->";
        } else {
            topLine = "Нет активного заказа";
            subLine = "Возьмите заказ в терминале";
            topColor = 0xAAAAAA;
            subColor = 0x7A8C7D;
        }

        guiGraphics.pose().pushPose();
        guiGraphics.pose().translate(36.0F, 22.0F, 0.0F);
        guiGraphics.pose().scale(0.82F, 0.82F, 1.0F);
        guiGraphics.drawString(this.font, topLine, 0, 0, topColor, false);
        guiGraphics.drawString(this.font, subLine, 0, 12, subColor, false);
        guiGraphics.pose().popPose();
    }

    @Override
    public void render(GuiGraphics guiGraphics, int mouseX, int mouseY, float partialTick) {
        this.renderBackground(guiGraphics);
        super.render(guiGraphics, mouseX, mouseY, partialTick);
        this.renderTooltip(guiGraphics, mouseX, mouseY);
    }

    /**
     * Кнопка запуска станка без щелчка интерфейса:
     * по просьбе игрока звук звучит ТОЛЬКО во время 7-секундной работы самого станка.
     */
    private static class SilentStartButton extends AbstractButton {
        private final Runnable onPressAction;

        protected SilentStartButton(int x, int y, int width, int height, Component message, Runnable onPressAction) {
            super(x, y, width, height, message);
            this.onPressAction = onPressAction;
        }

        @Override
        public void onPress() {
            this.onPressAction.run();
        }

        @Override
        public void playDownSound(SoundManager handler) {
            // Без звука клика — звук идёт только во время самой работы станка.
        }

        @Override
        protected void updateWidgetNarration(NarrationElementOutput output) {
            this.defaultButtonNarrationText(output);
        }
    }
}
