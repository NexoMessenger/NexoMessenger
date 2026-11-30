package dev.elevator.modern.client;

import dev.elevator.modern.ElevatorConstants;
import dev.elevator.modern.network.ClientboundOpenElevatorScreenPacket;
import dev.elevator.modern.network.ElevatorNetwork;
import dev.elevator.modern.network.ServerboundElevatorActionPacket;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.Mth;

import java.util.ArrayList;
import java.util.List;

public class ElevatorFloorScreen extends Screen {
    private static final ResourceLocation TEXTURE = new ResourceLocation(
            "modern_elevator", "textures/gui/cabin_floor_menu.png");

    private final int cabinEntityId;
    private final int currentFloor;
    private final int moveDir;
    private final int activeTargetY;
    private final List<ClientboundOpenElevatorScreenPacket.FloorEntry> floors;

    private int page = 0;
    private final int itemsPerPage = 8;
    private Button closeButton;
    private Button openButton;
    private final List<Button> floorButtons = new ArrayList<>();

    public ElevatorFloorScreen(
            int cabinEntityId,
            int currentFloor,
            int moveDir,
            int activeTargetY,
            List<ClientboundOpenElevatorScreenPacket.FloorEntry> floors
    ) {
        super(Component.translatable("screen.modern_elevator.floor_menu"));
        this.cabinEntityId = cabinEntityId;
        this.currentFloor = currentFloor;
        this.moveDir = moveDir;
        this.activeTargetY = activeTargetY;
        this.floors = floors;
    }

    @Override
    protected void init() {
        super.init();
        int imageWidth = ElevatorConstants.GUI_WIDTH;
        int imageHeight = ElevatorConstants.GUI_HEIGHT;
        int leftPos = (this.width - imageWidth) / 2;
        int topPos = (this.height - imageHeight) / 2;

        // Кнопка закрытия [X]
        this.closeButton = Button.builder(
                Component.literal("[X]"),
                btn -> {
                    sendAction(ElevatorConstants.ACTION_CLOSE_DOORS, 0);
                    this.minecraft.setScreen(null);
                })
                .bounds(leftPos + 154, topPos + 8, 13, 13)
                .build();
        this.addRenderableWidget(this.closeButton);

        // Кнопка открытия дверей <|> ОТКР
        this.openButton = Button.builder(
                Component.literal("<|> ОТКР"),
                btn -> {
                    sendAction(ElevatorConstants.ACTION_OPEN_DOORS, 0);
                })
                .bounds(leftPos + 18, topPos + 188, 66, 22)
                .build();
        this.addRenderableWidget(this.openButton);

        // Кнопка закрытия дверей >|< ЗАКР
        Button closeDoorButton = Button.builder(
                Component.literal(">|< ЗАКР"),
                btn -> {
                    sendAction(ElevatorConstants.ACTION_CLOSE_DOORS, 0);
                })
                .bounds(leftPos + 92, topPos + 188, 66, 22)
                .build();
        this.addRenderableWidget(closeDoorButton);

        renderFloorButtons(leftPos, topPos, imageWidth, imageHeight);
    }

    private void renderFloorButtons(int leftPos, int topPos, int imageWidth, int imageHeight) {
        for (Button b : this.floorButtons) {
            this.removeWidget(b);
        }
        this.floorButtons.clear();

        int start = this.page * this.itemsPerPage;
        int end = Math.min(start + this.itemsPerPage, this.floors.size());

        for (int i = start; i < end; i++) {
            ClientboundOpenElevatorScreenPacket.FloorEntry entry = this.floors.get(i);
            int relY = i - start;
            int btnX = leftPos + 184;
            int btnY = topPos + (relY * 24);

            boolean active = (entry.floorY() == this.activeTargetY);
            boolean isCurrent = (entry.floorNumber() == this.currentFloor);

            Component label = Component.literal(String.valueOf(entry.floorNumber()));
            Button btn = Button.builder(label, btn2 -> {
                sendAction(ElevatorConstants.ACTION_GO_TO_FLOOR, entry.floorY());
                this.minecraft.setScreen(null);
            })
            .bounds(btnX, btnY, 20, 20)
            .build();

            // Окрашиваем активный пункт синим свечением (активный LCD-выбор)
            if (active) {
                btn.active = true;
                btn.setMessage(Component.literal(String.valueOf(entry.floorNumber())).withStyle(style -> style.withColor(0x0088FF)));
            } else if (isCurrent) {
                btn.setMessage(Component.literal(String.valueOf(entry.floorNumber())).withStyle(style -> style.withColor(0x888888)));
            }

            this.addRenderableWidget(btn);
            this.floorButtons.add(btn);
        }

        // Пагинация (если > 8 этажей)
        if (this.floors.size() > this.itemsPerPage) {
            int pageCount = (int) Math.ceil((double) this.floors.size() / this.itemsPerPage);
            Button prevBtn = Button.builder(
                    Component.literal("◄"),
                    btn -> {
                        if (this.page > 0) {
                            this.page--;
                            renderFloorButtons(leftPos, topPos, imageWidth, imageHeight);
                        }
                    })
                    .bounds(leftPos + 18, topPos + 155, 20, 20)
                    .build();
            prevBtn.active = (this.page > 0);
            this.addRenderableWidget(prevBtn);

            Button nextBtn = Button.builder(
                    Component.literal("►"),
                    btn -> {
                        if (this.page < pageCount - 1) {
                            this.page++;
                            renderFloorButtons(leftPos, topPos, imageWidth, imageHeight);
                        }
                    })
                    .bounds(leftPos + 138, topPos + 155, 20, 20)
                    .build();
            nextBtn.active = (this.page < pageCount - 1);
            this.addRenderableWidget(nextBtn);
        }
    }

    private void sendAction(int actionType, int targetFloorY) {
        ElevatorNetwork.CHANNEL.sendToServer(
                new ServerboundElevatorActionPacket(this.cabinEntityId, actionType, targetFloorY));
    }

    @Override
    public void render(GuiGraphics guiGraphics, int mouseX, int mouseY, float partialTick) {
        guiGraphics.fill(0, 0, this.width, this.height, 0x80000000); // просто фон, если нужно
        guiGraphics.blit(TEXTURE, this.leftPos, this.topPos, 0, 0, this.imageWidth, this.imageHeight, this.imageWidth, this.imageHeight);

        // LCD-экран: номер этажа и направление
        String lcdText = ElevatorConstants.formatCabinLcdFloor(this.currentFloor, this.moveDir);
        guiGraphics.drawString(this.font, lcdText, this.leftPos + 34, this.topPos + 12, 0x0088FF);

        super.render(guiGraphics, mouseX, mouseY, partialTick);
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }
}
