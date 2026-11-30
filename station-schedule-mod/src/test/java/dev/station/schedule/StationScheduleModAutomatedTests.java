package dev.station.schedule;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import dev.station.schedule.block.BoardGeometry;
import dev.station.schedule.data.BoardScheduleData;
import dev.station.schedule.data.ScheduleRow;
import io.netty.buffer.Unpooled;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.FriendlyByteBuf;
import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class StationScheduleModAutomatedTests {

    @Test
    void testDefaultBoardHasZeroHardcodedCities() {
        BoardScheduleData def = BoardScheduleData.createDefault();
        assertEquals("Добро пожаловать !", def.upperLine());
        assertEquals(7, def.rows().size());
        assertFalse(def.hasAnyRowContent(), "Новое табло должно быть чистым без зашитых городов");
        for (int i = 0; i < 7; i++) {
            assertTrue(def.row(i).isEmpty());
        }
    }

    @Test
    void testWorldClockConversionMatchesStationTime() {
        assertEquals("06:00", ScheduleConstants.formatWorldClock(0L, true));
        assertEquals("08:36", ScheduleConstants.formatWorldClock(2600L, true));
        assertEquals("08 36", ScheduleConstants.formatWorldClock(2600L, false));
        assertEquals("12:00", ScheduleConstants.formatWorldClock(6000L, true));
        assertEquals("18:36", ScheduleConstants.formatWorldClock(12600L, true));
        assertEquals("00:00", ScheduleConstants.formatWorldClock(18000L, true));
        assertEquals("08:36", ScheduleConstants.formatWorldClock(24000L + 2600L, true));
    }

    @Test
    void testSanitizationAndNbtAndNetworkRoundTrip() {
        ScheduleRow row1 = new ScheduleRow(
                " 014\n",
                "Скорый",
                "Центральная",
                "08:40",
                "08:55",
                "1",
                "0"
        );
        ScheduleRow row2 = new ScheduleRow(
                "12345678999", // должно аккуратно обрезаться до MAX_TRAIN_NO (8)
                "Экспресс",
                "Новосибирск-Главный",
                "14:10",
                "14:35",
                "3А",
                "15"
        );

        BoardScheduleData data = new BoardScheduleData(
                "  Вокзал Сити — Добро пожаловать!  ",
                List.of(row1, row2)
        );

        assertTrue(data.hasAnyRowContent());
        assertEquals("014", data.row(0).trainNumber());
        assertEquals("Центральная", data.row(0).destination());
        assertEquals("12345678", data.row(1).trainNumber());
        assertTrue(data.row(2).isEmpty());

        // 1. Проверка сохранения/чтения NBT
        CompoundTag nbt = new CompoundTag();
        data.saveToTag(nbt);
        BoardScheduleData fromNbt = BoardScheduleData.loadFromTag(nbt);
        assertEquals(data.upperLine(), fromNbt.upperLine());
        assertEquals(data.row(0), fromNbt.row(0));
        assertEquals(data.row(1), fromNbt.row(1));
        assertTrue(fromNbt.row(6).isEmpty());

        // 2. Проверка сетевого пакета FriendlyByteBuf
        FriendlyByteBuf buf = new FriendlyByteBuf(Unpooled.buffer());
        data.writeToBuf(buf);
        BoardScheduleData fromNet = BoardScheduleData.readFromBuf(buf);
        assertEquals(data.upperLine(), fromNet.upperLine());
        assertEquals(data.row(0), fromNet.row(0));
        assertEquals(data.row(1), fromNet.row(1));
    }

    @Test
    void testMultiBlockCoordinateRoundTripAllDirections() {
        BlockPos master = new BlockPos(100, 68, -40);
        for (Direction facing : List.of(Direction.NORTH, Direction.SOUTH, Direction.EAST, Direction.WEST)) {
            Direction right = BoardGeometry.getRightDirection(facing);
            assertNotEquals(facing, right);
            assertNotEquals(facing.getOpposite(), right);

            for (int px = 0; px < ScheduleConstants.BOARD_BLOCKS_W; px++) {
                for (int py = 0; py < ScheduleConstants.BOARD_BLOCKS_H; py++) {
                    BlockPos part = BoardGeometry.getPartPos(master, facing, px, py);
                    BlockPos recoveredMaster = BoardGeometry.getMasterPos(part, facing, px, py);
                    assertEquals(master, recoveredMaster,
                            "Обратный расчёт masterPos должен совпадать для " + facing + " (" + px + "," + py + ")");
                }
            }
        }
    }

    @Test
    void testAllTexturesModelsBlockstatesAndDataResourcesValid() throws Exception {
        // 1. Проверка размеров всех текстур (степени двойки / без мыла)
        Map<String, int[]> expectedTexSizes = Map.of(
                "/assets/station_schedule/textures/entity/board_front_empty.png", new int[]{512, 256},
                "/assets/station_schedule/textures/gui/schedule_menu_gui.png", new int[]{512, 256},
                "/assets/station_schedule/textures/block/board_item_front.png", new int[]{256, 256},
                "/assets/station_schedule/textures/block/board_casing_side.png", new int[]{32, 32},
                "/assets/station_schedule/textures/block/board_mount_bracket.png", new int[]{16, 32},
                "/assets/station_schedule/textures/block/board_frame_dark.png", new int[]{16, 16},
                "/assets/station_schedule/textures/item/schedule_remote.png", new int[]{16, 16}
        );

        for (Map.Entry<String, int[]> e : expectedTexSizes.entrySet()) {
            try (InputStream is = getClass().getResourceAsStream(e.getKey())) {
                assertNotNull(is, "Отсутствует текстура: " + e.getKey());
                BufferedImage img = ImageIO.read(is);
                assertNotNull(img);
                assertEquals(e.getValue()[0], img.getWidth(), "Ширина " + e.getKey());
                assertEquals(e.getValue()[1], img.getHeight(), "Высота " + e.getKey());
            }
        }

        // 2. Проверка всех 96 вариантов blockstates и границ кубоидов [-16..32] во всех моделях
        try (InputStream bsStream = getClass().getResourceAsStream("/assets/station_schedule/blockstates/schedule_board.json")) {
            assertNotNull(bsStream);
            JsonObject bsJson = JsonParser.parseReader(new InputStreamReader(bsStream, StandardCharsets.UTF_8)).getAsJsonObject();
            JsonObject variants = bsJson.getAsJsonObject("variants");
            assertEquals(96, variants.size(), "Должно быть 4 * 3 * 4 * 2 = 96 состояний блока");

            for (Map.Entry<String, JsonElement> v : variants.entrySet()) {
                String modelRef = v.getValue().getAsJsonObject().get("model").getAsString();
                String modelPath = "/assets/station_schedule/models/" + modelRef.substring("station_schedule:".length()) + ".json";
                try (InputStream ms = getClass().getResourceAsStream(modelPath)) {
                    assertNotNull(ms, "Отсутствует 3D-модель: " + modelPath);
                    JsonObject mJson = JsonParser.parseReader(new InputStreamReader(ms, StandardCharsets.UTF_8)).getAsJsonObject();
                    JsonArray elements = mJson.getAsJsonArray("elements");
                    assertTrue(elements.size() >= 1);
                    for (JsonElement el : elements) {
                        JsonObject box = el.getAsJsonObject();
                        for (String boundKey : List.of("from", "to")) {
                            JsonArray arr = box.getAsJsonArray(boundKey);
                            for (int i = 0; i < 3; i++) {
                                double coord = arr.get(i).getAsDouble();
                                assertTrue(coord >= -16.0 && coord <= 32.0,
                                        "Координата вне лимита Minecraft [-16..32] в " + modelPath + ": " + coord);
                            }
                        }
                    }
                }
            }
        }

        // 3. Проверка переводов, таблицы добычи и рецептов выживания
        for (String res : List.of(
                "/assets/station_schedule/lang/ru_ru.json",
                "/assets/station_schedule/lang/en_us.json",
                "/data/station_schedule/loot_tables/blocks/schedule_board.json",
                "/data/station_schedule/recipes/schedule_board.json",
                "/data/station_schedule/recipes/schedule_remote.json",
                "/data/minecraft/tags/blocks/mineable/pickaxe.json"
        )) {
            try (InputStream is = getClass().getResourceAsStream(res)) {
                assertNotNull(is, "Отсутствует ресурс: " + res);
                JsonObject parsed = JsonParser.parseReader(new InputStreamReader(is, StandardCharsets.UTF_8)).getAsJsonObject();
                assertNotNull(parsed);
            }
        }
    }
}
