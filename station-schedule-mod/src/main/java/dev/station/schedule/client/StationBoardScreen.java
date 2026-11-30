package dev.station.schedule.client;

import dev.station.schedule.ScheduleConstants;
import dev.station.schedule.data.BoardScheduleData;
import dev.station.schedule.data.ScheduleRow;
import dev.station.schedule.network.ModNetwork;
import dev.station.schedule.network.ServerboundSaveBoardSchedulePacket;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.AbstractButton;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.narration.NarrationElementOutput;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import org.lwjgl.glfw.GLFW;

import java.util.ArrayList;
import java.util.List;

/**
 * Клиентское окно настройки вокзального табло (408×236 пикселей).
 * Открывается при клике ПКМ «Пультом настройки табло» по любой секции табло.
 */
public class StationBoardScreen extends Screen {
    private static final ResourceLocation GUI_TEXTURE =
            new ResourceLocation(ScheduleConstants.MODID, "textures/gui/schedule_menu_gui.png");

    // Координаты (x0, x1) всех 7 полей в каждой строке на текстуре schedule_menu_gui.png
    private static final int[][] FIELD_BOUNDS = new int[][]{
            {22,  73,  ScheduleConstants.MAX_TRAIN_NO,    0xFF664E}, // № поезда
            {76,  129, ScheduleConstants.MAX_CATEGORY,    0xFF664E}, // Категория
            {132, 227, ScheduleConstants.MAX_DESTINATION, 0xFFAC34}, // Город / Станция
            {230, 281, ScheduleConstants.MAX_ARRIVAL,     0xFFA430}, // Прибывает
            {284, 331, ScheduleConstants.MAX_DEPARTURE,   0xFFA430}, // Отправл.
            {334, 358, ScheduleConstants.MAX_TRACK,       0xFFC03E}, // Путь
            {361, 400, ScheduleConstants.MAX_DELAY,       0x60EE4E}, // Опозд.
    };

    private final BlockPos masterPos;
    private BoardScheduleData workingData;

    private int leftPos;
    private int topPos;

    private EditBox upperLineBox;
    private EditBox[][] rowBoxes;

    public StationBoardScreen(BlockPos masterPos, BoardScheduleData initialData) {
        super(Component.literal("Настройка табло расписания"));
        this.masterPos = masterPos;
        this.workingData = (initialData != null) ? initialData : BoardScheduleData.createDefault();
    }

    @Override
    protected void init() {
        if (this.upperLineBox != null && this.rowBoxes != null) {
            this.workingData = collectCurrentData();
        }
        super.init();

        this.leftPos = (this.width - ScheduleConstants.GUI_WIDTH) / 2;
        this.topPos = (this.height - ScheduleConstants.GUI_HEIGHT) / 2;

        // 1. Поле верхней бегущей строки / приветствия (104, 28) .. (401, 44)
        this.upperLineBox = createCleanBox(
                this.leftPos + 108,
                this.topPos + 32,
                290,
                10,
                ScheduleConstants.MAX_UPPER_LINE,
                0xFFA830,
                this.workingData.upperLine(),
                "Верхняя строка"
        );
        this.addRenderableWidget(this.upperLineBox);

        // 2. 7 строк × 7 полей расписания поездов
        this.rowBoxes = new EditBox[ScheduleConstants.ROW_COUNT][FIELD_BOUNDS.length];
        for (int r = 0; r < ScheduleConstants.ROW_COUNT; r++) {
            ScheduleRow rowData = this.workingData.row(r);
            String[] initialValues = new String[]{
                    rowData.trainNumber(),
                    rowData.category(),
                    rowData.destination(),
                    rowData.arrival(),
                    rowData.departure(),
                    rowData.track(),
                    rowData.delay()
            };
            int ry0 = this.topPos + 67 + r * 19;

            for (int c = 0; c < FIELD_BOUNDS.length; c++) {
                int fx0 = FIELD_BOUNDS[c][0];
                int fx1 = FIELD_BOUNDS[c][1];
                int maxLen = FIELD_BOUNDS[c][2];
                int textColor = FIELD_BOUNDS[c][3];

                EditBox box = createCleanBox(
                        this.leftPos + fx0 + 3,
                        ry0 + 4,
                        (fx1 - fx0) - 5,
                        10,
                        maxLen,
                        textColor,
                        initialValues[c],
                        "Строка " + (r + 1)
                );
                this.rowBoxes[r][c] = box;
                this.addRenderableWidget(box);
            }
        }

        // 3. Четыре функциональные кнопки точно поверх пиксельной текстуры меню
        // 3A. Крестик [X] справа сверху (386..401, 6..21)
        this.addRenderableWidget(new HotspotButton(
                this.leftPos + 386, this.topPos + 6, 16, 16,
                Component.literal("Закрыть"),
                0xFFFF7A70,
                this::onClose
        ));

        // 3B. Зелёная кнопка «СОХРАНИТЬ НА ТАБЛО» (8..184, 206..228)
        this.addRenderableWidget(new HotspotButton(
                this.leftPos + 8, this.topPos + 206, 177, 23,
                Component.literal("Сохранить на табло"),
                0xFF7CFF85,
                this::saveAndClose
        ));

        // 3C. Янтарная кнопка «ОЧИСТИТЬ» (192..290, 206..228)
        this.addRenderableWidget(new HotspotButton(
                this.leftPos + 192, this.topPos + 206, 99, 23,
                Component.literal("Очистить строки"),
                0xFFFFC85C,
                this::clearAllRows
        ));

        // 3D. Серая кнопка «ЗАКРЫТЬ» (298..400, 206..228)
        this.addRenderableWidget(new HotspotButton(
                this.leftPos + 298, this.topPos + 206, 103, 23,
                Component.literal("Закрыть"),
                0xFFD8E2EE,
                this::onClose
        ));

        this.setInitialFocus(this.rowBoxes[0][0]);
    }

    private EditBox createCleanBox(
            int x, int y, int width, int height,
            int maxLength, int color, String initialValue, String label
    ) {
        EditBox box = new EditBox(this.font, x, y, width, height, Component.literal(label));
        box.setBordered(false);
        box.setMaxLength(maxLength);
        box.setTextColor(color);
        box.setTextColorUneditable(0x808890);
        box.setValue(initialValue != null ? initialValue : "");
        return box;
    }

    private BoardScheduleData collectCurrentData() {
        String upper = (this.upperLineBox != null) ? this.upperLineBox.getValue() : ScheduleConstants.DEFAULT_UPPER_LINE;
        List<ScheduleRow> collected = new ArrayList<>(ScheduleConstants.ROW_COUNT);
        for (int r = 0; r < ScheduleConstants.ROW_COUNT; r++) {
            if (this.rowBoxes != null && this.rowBoxes[r] != null) {
                collected.add(new ScheduleRow(
                        this.rowBoxes[r][0].getValue(),
                        this.rowBoxes[r][1].getValue(),
                        this.rowBoxes[r][2].getValue(),
                        this.rowBoxes[r][3].getValue(),
                        this.rowBoxes[r][4].getValue(),
                        this.rowBoxes[r][5].getValue(),
                        this.rowBoxes[r][6].getValue()
                ));
            } else {
                collected.add(ScheduleRow.EMPTY);
            }
        }
        return new BoardScheduleData(upper, collected);
    }

    private void saveAndClose() {
        BoardScheduleData updated = collectCurrentData();
        ModNetwork.CHANNEL.sendToServer(new ServerboundSaveBoardSchedulePacket(this.masterPos, updated));
        this.onClose();
    }

    private void clearAllRows() {
        if (this.rowBoxes == null) {
            return;
        }
        for (int r = 0; r < ScheduleConstants.ROW_COUNT; r++) {
            for (int c = 0; c < FIELD_BOUNDS.length; c++) {
                this.rowBoxes[r][c].setValue("");
            }
        }
    }

    @Override
    public void tick() {
        super.tick();
        if (this.upperLineBox != null) {
            this.upperLineBox.tick();
        }
        if (this.rowBoxes != null) {
            for (int r = 0; r < ScheduleConstants.ROW_COUNT; r++) {
                for (int c = 0; c < FIELD_BOUNDS.length; c++) {
                    this.rowBoxes[r][c].tick();
                }
            }
        }
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (keyCode == GLFW.GLFW_KEY_ESCAPE) {
            this.onClose();
            return true;
        }
        if (keyCode == GLFW.GLFW_KEY_ENTER || keyCode == GLFW.GLFW_KEY_KP_ENTER) {
            if ((modifiers & GLFW.GLFW_MOD_CONTROL) != 0) {
                saveAndClose();
                return true;
            }
            if (moveFocusToNextRow()) {
                return true;
            }
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    private boolean moveFocusToNextRow() {
        if (this.rowBoxes == null) {
            return false;
        }
        for (int r = 0; r < ScheduleConstants.ROW_COUNT; r++) {
            for (int c = 0; c < FIELD_BOUNDS.length; c++) {
                if (this.rowBoxes[r][c].isFocused()) {
                    int nextR = (r + 1) % ScheduleConstants.ROW_COUNT;
                    this.setFocused(this.rowBoxes[nextR][c]);
                    this.rowBoxes[r][c].setFocused(false);
                    this.rowBoxes[nextR][c].setFocused(true);
                    return true;
                }
            }
        }
        return false;
    }

    @Override
    public void render(GuiGraphics guiGraphics, int mouseX, int mouseY, float partialTick) {
        this.renderBackground(guiGraphics);

        // Фон пиксельной менюшки (408×236 из листа 512×256 без растяжения)
        guiGraphics.blit(
                GUI_TEXTURE,
                this.leftPos,
                this.topPos,
                0.0F,
                0.0F,
                ScheduleConstants.GUI_WIDTH,
                ScheduleConstants.GUI_HEIGHT,
                ScheduleConstants.GUI_TEX_W,
                ScheduleConstants.GUI_TEX_H
        );

        // Подсветка активного поля ввода янтарной рамкой (как на согласованном макете)
        if (this.upperLineBox != null && this.upperLineBox.isFocused()) {
            drawOutline(guiGraphics, this.leftPos + 104, this.topPos + 28, 298, 17, 0xFFFF9C2A);
        }
        if (this.rowBoxes != null) {
            for (int r = 0; r < ScheduleConstants.ROW_COUNT; r++) {
                int ry0 = this.topPos + 67 + r * 19;
                for (int c = 0; c < FIELD_BOUNDS.length; c++) {
                    if (this.rowBoxes[r][c].isFocused()) {
                        int fx0 = FIELD_BOUNDS[c][0];
                        int fx1 = FIELD_BOUNDS[c][1];
                        drawOutline(guiGraphics, this.leftPos + fx0, ry0, (fx1 - fx0) + 1, 17, 0xFFFF9C2A);
                    }
                }
            }
        }

        super.render(guiGraphics, mouseX, mouseY, partialTick);
    }

    private static void drawOutline(GuiGraphics g, int x, int y, int w, int h, int color) {
        g.fill(x, y, x + w, y + 1, color);
        g.fill(x, y + h - 1, x + w, y + h, color);
        g.fill(x, y + 1, x + 1, y + h - 1, color);
        g.fill(x + w - 1, y + 1, x + w, y + h - 1, color);
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    /**
     * Прозрачная кнопка поверх нарисованной пиксельной кнопки в текстуре GUI:
     * сохраняет авторский пиксель-арт и подсвечивает контур при наведении мыши.
     */
    private static final class HotspotButton extends AbstractButton {
        private final int hoverBorderColor;
        private final Runnable action;

        private HotspotButton(
                int x, int y, int width, int height,
                Component narrationTitle,
                int hoverBorderColor,
                Runnable action
        ) {
            super(x, y, width, height, narrationTitle);
            this.hoverBorderColor = hoverBorderColor;
            this.action = action;
        }

        @Override
        public void onPress() {
            this.action.run();
        }

        @Override
        protected void renderWidget(GuiGraphics guiGraphics, int mouseX, int mouseY, float partialTick) {
            if (this.isHoveredOrFocused()) {
                guiGraphics.fill(
                        this.getX() + 1,
                        this.getY() + 1,
                        this.getX() + this.width - 1,
                        this.getY() + this.height - 1,
                        0x1FFFFFFF
                );
                drawOutline(guiGraphics, this.getX(), this.getY(), this.width, this.height, this.hoverBorderColor);
            }
        }

        @Override
        protected void updateWidgetNarration(NarrationElementOutput output) {
            this.defaultButtonNarrationText(output);
        }
    }
}
