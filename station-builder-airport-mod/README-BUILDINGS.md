# Конструктор 0.3.0 — экспериментальная сборка

Заменяет предыдущий JAR `station_builder` (не ставить две версии одновременно). Minecraft Java 1.20.1, Forge. Проверять на копии мира.

* Во вкладке «Постройки»: новый зелёный дом, вокзал, ТЦ и завод. Синий, жёлтый и большой дома остались старых версий; лифты не добавлены. В зелёном доме нет подъёма на верхние этажи в выживании, шахты пустые.
* Вокзал: три платформы 110 блоков, без рельсов; остановка и площадь декоративные. ТЦ: декоративные магазины/стойки.
* Завод: 24 станка и одна линия сдачи с приёмником, прямым конвейером и сундуком в складе. Терминал перенесён из офиса к линии. Для установки завода требуется слесарный мод с конвейером **1.1.0** (`samosbor_locksmith`); без него завод не строится. Другие здания мода не требуют.
* ПКМ инструментом открывает выбор; R поворачивает каркас, ПКМ ставит, X отменяет. Только творческий режим. Каркас для больших зданий прорежен. Блоки на месте размещения должны быть воздухом, весь участок — загружен и разрешён. Внутренние пустоты не расчищаются; существующие блоки не удаляются. Сама постройка автоматически не отменяется.
* Схемы большие (до 37 тысяч блоков), установка может подвесить сервер. Не размещайте рядом с ценными постройками, делайте резервную копию.

## Airport prototype 0.5.0 — unfinished
Separate experimental copy; not a finished release. Requires `airport_baggage`
on both client and server. It will **not excavate**: the whole basement volume
relative to the placement anchor x=5..105, y=-7..-1, z=18..58 must be cleared
before placement, including the interior. The constructor checks the interior
and all planned blocks, loaded chunks and permissions; it refuses any occupied
space instead of deleting it. The relative coordinates rotate with the building.

The airport now includes five walkable gate corridors and an apron. The airport uses 12 low feeder belts, two opposing collectors and two separate
slopes to warehouse chests. Check-in monitors, security scanners and signs are decorative, not real passenger operations.
Two arrival carousels are separate closed loops: load bags by hand; they are
not connected to flights or the outbound storage.
Requires gameplay and long-route integration testing before distribution.
The service staircase also needs headroom cleared outside the warehouse:
relative x=99..101, z=57..68, at least two blocks above each descending step.
The plan does not clear that space either.
