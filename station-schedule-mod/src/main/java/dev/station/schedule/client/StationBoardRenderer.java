package dev.station.schedule.client;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.mojang.math.Axis;
import dev.station.schedule.ScheduleConstants;
import dev.station.schedule.block.StationBoardBlock;
import dev.station.schedule.blockentity.StationBoardBlockEntity;
import dev.station.schedule.data.BoardScheduleData;
import dev.station.schedule.data.ScheduleRow;
import net.minecraft.client.gui.Font;
import net.minecraft.client.renderer.LightTexture;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.blockentity.BlockEntityRenderer;
import net.minecraft.client.renderer.blockentity.BlockEntityRendererProvider;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import org.joml.Matrix3f;
import org.joml.Matrix4f;

/**
 * Отрисовщик 3D-экрана вокзального табло (4×2 блока):
 * 1) Рисует чёткую пиксельную лицевую панель board_front_empty.png (без зашитых городов);
 * 2) Поверх неё зажигает живые часы, верхнюю бегущую строку и все вписанные игроком строки поездов
 *    в режиме полного свечения диодов (FULL_BRIGHT).
 */
public class StationBoardRenderer implements BlockEntityRenderer<StationBoardBlockEntity> {
    private static final ResourceLocation BOARD_FRONT_TEXTURE =
            new ResourceLocation(ScheduleConstants.MODID, "textures/entity/board_front_empty.png");

    private static final float U_MAX = (float) ScheduleConstants.BOARD_PIXEL_W / (float) ScheduleConstants.BOARD_TEX_W;
    private static final float V_MAX = (float) ScheduleConstants.BOARD_PIXEL_H / (float) ScheduleConstants.BOARD_TEX_H;

    // Масштаб: 416 пикселей табло = 4.0 игровых блока -> 1 пиксель = 1/104 блока
    private static final float PIXEL_TO_BLOCK = 4.0F / (float) ScheduleConstants.BOARD_PIXEL_W;

    // Цвета светодиодов точно по эталонному снимку табло
    private static final int COLOR_CLOCK_WHITE  = 0xE8F6FF;
    private static final int COLOR_TICKER_AMBER = 0xFFA42E;
    private static final int COLOR_RED_ORANGE   = 0xFF5E42;
    private static final int COLOR_CITY_AMBER   = 0xFFA82E;
    private static final int COLOR_TIME_AMBER   = 0xFF9826;
    private static final int COLOR_TRACK_AMBER  = 0xFFBC3A;
    private static final int COLOR_DELAY_GREEN  = 0x58F248;

    private final Font font;

    public StationBoardRenderer(BlockEntityRendererProvider.Context ctx) {
        this.font = ctx.getFont();
    }

    @Override
    public void render(
            StationBoardBlockEntity blockEntity,
            float partialTick,
            PoseStack poseStack,
            MultiBufferSource bufferSource,
            int packedLight,
            int packedOverlay
    ) {
        BlockState state = blockEntity.getBlockState();
        if (!(state.getBlock() instanceof StationBoardBlock)) {
            return;
        }
        if (state.getValue(StationBoardBlock.PART_X) != 0 || state.getValue(StationBoardBlock.PART_Y) != 0) {
            return;
        }

        Direction facing = state.getValue(StationBoardBlock.FACING);
        float rotY = switch (facing) {
            case EAST -> 90.0F;
            case SOUTH -> 180.0F;
            case WEST -> 270.0F;
            default -> 0.0F;
        };

        int boardLight = LightTexture.pack(
                Math.max(LightTexture.block(packedLight), 10),
                LightTexture.sky(packedLight)
        );

        poseStack.pushPose();
        poseStack.translate(0.5D, 0.0D, 0.5D);
        poseStack.mulPose(Axis.YP.rotationDegrees(-rotY));

        // 1. Лицевая панель табло (4.0 блока в ширину: dx от +0.5 до -3.5; 2.0 блока в высоту: dy от 0.0 до +2.0)
        drawBoardFrontQuad(poseStack, bufferSource, boardLight);

        // 2. Светодиодный слой в координатах пикселей табло (0..416 по X, 0..208 по Y)
        poseStack.pushPose();
        poseStack.translate(0.5F, 2.0F, 0.1825F);
        poseStack.scale(-PIXEL_TO_BLOCK, -PIXEL_TO_BLOCK, PIXEL_TO_BLOCK);

        Level level = blockEntity.getLevel();
        long dayTime = (level != null) ? level.getDayTime() : 2600L;
        long gameTime = (level != null) ? level.getGameTime() : 0L;
        boolean blinkColon = ((gameTime / 15L) % 2L) == 0L;

        String clockColon = ScheduleConstants.formatWorldClock(dayTime, blinkColon);
        String clockSolid = ScheduleConstants.formatWorldClock(dayTime, true);

        // 2A. Цифровые часы в правом верхнем окошке (x = 358..405, y = 10..37, центр 382, 24)
        drawFittedText(
                poseStack, bufferSource,
                clockColon,
                359.0F, 20.0F, 45.0F, 1.32F,
                true, COLOR_CLOCK_WHITE
        );

        BoardScheduleData data = blockEntity.getScheduleData();

        // 2B. Верхняя светодиодная строка (y = 42..57): время слева + приветствие/бегущая строка справа
        drawFittedText(
                poseStack, bufferSource,
                clockSolid,
                11.0F, 46.0F, 48.0F, 0.92F,
                false, COLOR_TICKER_AMBER
        );

        String upper = data.upperLine();
        if (!upper.isEmpty()) {
            drawRightAlignedFittedText(
                    poseStack, bufferSource,
                    upper,
                    68.0F, 404.0F, 46.0F, 0.95F,
                    COLOR_TICKER_AMBER
            );
        }

        // 2C. 7 строк расписания поездов (по умолчанию пустые; светятся только заполненные поля)
        for (int r = 0; r < ScheduleConstants.ROW_COUNT; r++) {
            ScheduleRow row = data.row(r);
            if (row.isEmpty()) {
                continue;
            }
            float rowY = 84.0F + r * 17.0F;

            // 1. № поезда (x = 7..60)
            if (!row.trainNumber().isEmpty()) {
                drawFittedText(poseStack, bufferSource, row.trainNumber(),
                        10.0F, rowY, 48.0F, 0.95F, false, COLOR_RED_ORANGE);
            }
            // 2. Категория (x = 61..116)
            if (!row.category().isEmpty()) {
                drawFittedText(poseStack, bufferSource, row.category(),
                        64.0F, rowY, 50.0F, 0.95F, false, COLOR_RED_ORANGE);
            }
            // 3. Назначение / Город (x = 117..218, по центру широкой секции)
            if (!row.destination().isEmpty()) {
                drawFittedText(poseStack, bufferSource, row.destination(),
                        120.0F, rowY, 96.0F, 1.0F, true, COLOR_CITY_AMBER);
            }
            // 4. Прибытие (x = 219..267)
            if (!row.arrival().isEmpty()) {
                drawFittedText(poseStack, bufferSource, row.arrival(),
                        222.0F, rowY, 43.0F, 0.95F, false, COLOR_TIME_AMBER);
            }
            // 5. Отправление (x = 268..330)
            if (!row.departure().isEmpty()) {
                drawFittedText(poseStack, bufferSource, row.departure(),
                        271.0F, rowY, 56.0F, 0.95F, false, COLOR_TIME_AMBER);
            }
            // 6. Путь (x = 331..356, по центру)
            if (!row.track().isEmpty()) {
                drawFittedText(poseStack, bufferSource, row.track(),
                        333.0F, rowY, 22.0F, 0.95F, true, COLOR_TRACK_AMBER);
            }
            // 7. Опоздание (x = 357..408, по центру)
            if (!row.delay().isEmpty()) {
                drawFittedText(poseStack, bufferSource, row.delay(),
                        360.0F, rowY, 45.0F, 0.95F, true, COLOR_DELAY_GREEN);
            }
        }

        poseStack.popPose();
        poseStack.popPose();
    }

    private static void drawBoardFrontQuad(PoseStack poseStack, MultiBufferSource bufferSource, int light) {
        VertexConsumer consumer = bufferSource.getBuffer(RenderType.entityCutoutNoCull(BOARD_FRONT_TEXTURE));
        PoseStack.Pose pose = poseStack.last();
        Matrix4f m4 = pose.pose();
        Matrix3f m3 = pose.normal();

        float xLeft = 0.5F;
        float xRight = -3.5F;
        float yBottom = 0.0F;
        float yTop = 2.0F;
        float zFront = 0.1855F;

        // Вершины против часовой стрелки при взгляде со стороны -Z (NORTH)
        consumer.vertex(m4, xLeft, yTop, zFront)
                .color(255, 255, 255, 255)
                .uv(0.0F, 0.0F)
                .overlayCoords(OverlayTexture.NO_OVERLAY)
                .uv2(light)
                .normal(m3, 0.0F, 0.0F, -1.0F)
                .endVertex();

        consumer.vertex(m4, xLeft, yBottom, zFront)
                .color(255, 255, 255, 255)
                .uv(0.0F, V_MAX)
                .overlayCoords(OverlayTexture.NO_OVERLAY)
                .uv2(light)
                .normal(m3, 0.0F, 0.0F, -1.0F)
                .endVertex();

        consumer.vertex(m4, xRight, yBottom, zFront)
                .color(255, 255, 255, 255)
                .uv(U_MAX, V_MAX)
                .overlayCoords(OverlayTexture.NO_OVERLAY)
                .uv2(light)
                .normal(m3, 0.0F, 0.0F, -1.0F)
                .endVertex();

        consumer.vertex(m4, xRight, yTop, zFront)
                .color(255, 255, 255, 255)
                .uv(U_MAX, 0.0F)
                .overlayCoords(OverlayTexture.NO_OVERLAY)
                .uv2(light)
                .normal(m3, 0.0F, 0.0F, -1.0F)
                .endVertex();
    }

    private void drawFittedText(
            PoseStack poseStack,
            MultiBufferSource bufferSource,
            String text,
            float boxX,
            float baseY,
            float maxWidth,
            float baseScale,
            boolean centerInBox,
            int color
    ) {
        int rawW = this.font.width(text);
        if (rawW <= 0) {
            return;
        }
        float scale = baseScale;
        if (rawW * scale > maxWidth) {
            scale = Math.max(0.50F, maxWidth / (float) rawW);
        }
        float drawnW = rawW * scale;
        float drawX = centerInBox ? (boxX + (maxWidth - drawnW) * 0.5F) : boxX;
        float drawY = baseY + (8.0F - 8.0F * scale) * 0.5F;

        poseStack.pushPose();
        poseStack.translate(drawX, drawY, 0.0F);
        poseStack.scale(scale, scale, 1.0F);
        this.font.drawInBatch(
                Component.literal(text),
                0.0F,
                0.0F,
                color,
                false,
                poseStack.last().pose(),
                bufferSource,
                Font.DisplayMode.NORMAL,
                0,
                LightTexture.FULL_BRIGHT
        );
        poseStack.popPose();
    }

    private void drawRightAlignedFittedText(
            PoseStack poseStack,
            MultiBufferSource bufferSource,
            String text,
            float minX,
            float maxX,
            float baseY,
            float baseScale,
            int color
    ) {
        int rawW = this.font.width(text);
        if (rawW <= 0) {
            return;
        }
        float avail = maxX - minX;
        float scale = baseScale;
        if (rawW * scale > avail) {
            scale = Math.max(0.50F, avail / (float) rawW);
        }
        float drawnW = rawW * scale;
        float drawX = maxX - drawnW;
        float drawY = baseY + (8.0F - 8.0F * scale) * 0.5F;

        poseStack.pushPose();
        poseStack.translate(drawX, drawY, 0.0F);
        poseStack.scale(scale, scale, 1.0F);
        this.font.drawInBatch(
                Component.literal(text),
                0.0F,
                0.0F,
                color,
                false,
                poseStack.last().pose(),
                bufferSource,
                Font.DisplayMode.NORMAL,
                0,
                LightTexture.FULL_BRIGHT
        );
        poseStack.popPose();
    }

    @Override
    public boolean shouldRenderOffScreen(StationBoardBlockEntity blockEntity) {
        return true;
    }

    @Override
    public int getViewDistance() {
        return 128;
    }
}
