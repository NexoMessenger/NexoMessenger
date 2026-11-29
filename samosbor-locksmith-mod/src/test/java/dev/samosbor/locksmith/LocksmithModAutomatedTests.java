package dev.samosbor.locksmith;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import dev.samosbor.locksmith.order.OrderType;
import dev.samosbor.locksmith.order.PlayerOrderState;
import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class LocksmithModAutomatedTests {

    @Test
    void testLatheWorkDurationIsExactSevenSeconds() {
        assertEquals(140, LocksmithConstants.WORK_TIME_TICKS,
                "7 секунд при 20 тактах в секунду должны равняться ровно 140 тактам");
    }

    @Test
    void testInfiniteOrdersAndVarietyAndNoDoubleReward() {
        PlayerOrderState state = new PlayerOrderState();
        Random rng = new Random(12345L);
        Set<OrderType> seenAcrossShifts = new HashSet<>();

        long ticketSeq = 1000L;
        OrderType previousCompleted = null;

        for (int i = 0; i < 40; i++) {
            List<OrderType> offers = state.ensureAndGetOffers(rng);
            assertEquals(3, offers.size(), "Должно предлагаться 3 доступных заказа");
            assertEquals(3, new HashSet<>(offers).size(), "Все 3 заказа в списке должны быть разными");

            if (previousCompleted != null) {
                assertNotEquals(previousCompleted, offers.get(0),
                        "Первый предлагаемый заказ не должен повторять только что сданный");
            }

            OrderType chosen = offers.get(0);
            seenAcrossShifts.add(chosen);
            long ticket = ++ticketSeq;

            assertTrue(state.takeOrder(chosen, ticket, rng), "Игрок должен успешно взять заказ");
            assertTrue(state.hasActiveOrder());
            assertEquals(chosen, state.getActiveOrder());
            assertEquals(ticket, state.getActiveTicketId());

            // Нельзя взять второй заказ одновременно
            assertFalse(state.takeOrder(offers.get(1), ticket + 999, rng),
                    "Нельзя взять второй активный заказ одновременно");

            // Изготовление на станке помечает наряд как выпущенный
            assertFalse(state.isCraftedForActiveTicket());
            state.setCraftedForActiveTicket(true);
            assertTrue(state.isCraftedForActiveTicket());

            // Чужой или поддельный номер наряда не закрывает заказ
            assertFalse(state.completeActiveOrder(ticket + 1, rng));
            assertTrue(state.hasActiveOrder());

            // Сдача правильного наряда проходит ровно 1 раз
            assertTrue(state.completeActiveOrder(ticket, rng));
            assertFalse(state.hasActiveOrder());

            // Повторная попытка сдать тот же наряд блокируется (нельзя получить изумруд дважды!)
            assertFalse(state.completeActiveOrder(ticket, rng));

            previousCompleted = chosen;
        }

        assertEquals(40, state.getCompletedCount());
        assertEquals(5, seenAcrossShifts.size(),
                "В ходе работы должны встречаться все 5 видов слесарных изделий");
    }

    @Test
    void testStatePersistenceRoundTrip() {
        Random rng = new Random(77L);
        PlayerOrderState original = new PlayerOrderState();
        List<OrderType> offers = original.ensureAndGetOffers(rng);
        OrderType taken = offers.get(1);
        assertTrue(original.takeOrder(taken, 1055L, rng));
        original.setCraftedForActiveTicket(true);

        PlayerOrderState restored = new PlayerOrderState();
        restored.setRawState(
                original.getRawAvailableOffers(),
                "",
                original.getActiveOrder().id(),
                original.getActiveTicketId(),
                original.isCraftedForActiveTicket(),
                original.getLastCompletedOrderId(),
                original.getCompletedCount()
        );

        assertTrue(restored.hasActiveOrder());
        assertEquals(taken, restored.getActiveOrder());
        assertEquals(1055L, restored.getActiveTicketId());
        assertTrue(restored.isCraftedForActiveTicket());
    }

    @Test
    void test3DBlockModelsTexturesIconsGuiAndOggSoundResources() throws Exception {
        Set<Double> allowedAngles = Set.of(-45.0, -22.5, 0.0, 22.5, 45.0);

        for (String modelName : List.of("lathe.json", "terminal.json")) {
            String resPath = "/assets/samosbor_locksmith/models/block/" + modelName;
            try (InputStream is = getClass().getResourceAsStream(resPath)) {
                assertNotNull(is, "Отсутствует 3D-модель " + resPath);
                JsonObject root = JsonParser.parseReader(new InputStreamReader(is, StandardCharsets.UTF_8)).getAsJsonObject();

                JsonObject textures = root.getAsJsonObject("textures");
                assertNotNull(textures);
                for (Map.Entry<String, JsonElement> entry : textures.entrySet()) {
                    String texRef = entry.getValue().getAsString();
                    String pngPath = "/assets/" + texRef.replace(":", "/textures/") + ".png";
                    try (InputStream pngStream = getClass().getResourceAsStream(pngPath)) {
                        assertNotNull(pngStream, "Отсутствует текстура блока: " + pngPath);
                        BufferedImage img = ImageIO.read(pngStream);
                        assertNotNull(img);
                        assertTrue(img.getWidth() >= 16 && img.getHeight() >= 16);
                    }
                }

                JsonArray elements = root.getAsJsonArray("elements");
                assertTrue(elements.size() >= 20, "Модель должна быть полноценной объёмной 3D-моделью: " + modelName);
                for (JsonElement elElem : elements) {
                    JsonObject el = elElem.getAsJsonObject();
                    for (String coordKey : List.of("from", "to")) {
                        JsonArray arr = el.getAsJsonArray(coordKey);
                        assertEquals(3, arr.size());
                        for (int i = 0; i < 3; i++) {
                            double v = arr.get(i).getAsDouble();
                            assertTrue(v >= -16.0 && v <= 32.0,
                                    "Координата за пределами [-16, 32] в " + modelName + ": " + v);
                        }
                    }
                    if (el.has("rotation")) {
                        JsonObject rot = el.getAsJsonObject("rotation");
                        double angle = rot.get("angle").getAsDouble();
                        assertTrue(allowedAngles.contains(angle),
                                "Недопустимый угол вращения в JSON модели " + modelName + ": " + angle);
                    }
                }
            }
        }

        // Проверяем все 5 иконок изделий (16x16 PNG)
        for (OrderType type : OrderType.all()) {
            String iconPath = "/assets/samosbor_locksmith/textures/item/" + type.id() + ".png";
            try (InputStream is = getClass().getResourceAsStream(iconPath)) {
                assertNotNull(is, "Отсутствует иконка изделия: " + iconPath);
                BufferedImage icon = ImageIO.read(is);
                assertEquals(16, icon.getWidth());
                assertEquals(16, icon.getHeight());
            }
        }

        // Проверяем текстуру интерфейса станка (256x256 PNG)
        try (InputStream is = getClass().getResourceAsStream("/assets/samosbor_locksmith/textures/gui/lathe_gui.png")) {
            assertNotNull(is, "Отсутствует текстура GUI станка");
            BufferedImage gui = ImageIO.read(is);
            assertEquals(256, gui.getWidth());
            assertEquals(256, gui.getHeight());
        }

        // Проверяем звуковой файл работы станка (OGG Vorbis)
        try (InputStream is = getClass().getResourceAsStream("/assets/samosbor_locksmith/sounds/lathe_work.ogg")) {
            assertNotNull(is, "Отсутствует звуковой файл станка lathe_work.ogg");
            byte[] header = is.readNBytes(4);
            assertEquals("OggS", new String(header, StandardCharsets.US_ASCII),
                    "Файл звука станка должен быть корректным контейнером Ogg Vorbis");
        }
    }
}
