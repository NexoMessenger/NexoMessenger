# ─── NEXORA ACADEMY · Учебный модуль nexrail ────────────────────────────────
# Виртуальный игровой мир железной дороги: команды ученика не управляют
# настоящим транспортом, а только записывают структурированные события,
# которые потом анимирует браузерный симулятор (Canvas).
# Модуль живёт в виртуальной ФС Pyodide и подгружается воркером при запуске.

import json
import math

_events = []
_MAX_EVENTS = 500


def _emit(action, **payload):
    if len(_events) >= _MAX_EVENTS:
        raise RuntimeError(
            "Слишком много игровых команд. "
            "Попробуй уменьшить количество повторений."
        )
    _events.append({"action": action, "payload": payload})


def _number(value, minimum, maximum):
    if (
        isinstance(value, bool)
        or not isinstance(value, (int, float))
        or not math.isfinite(value)
        or value < minimum
        or value > maximum
    ):
        raise ValueError(f"Введите число от {minimum} до {maximum}")
    return value


def _count(value, label="количество"):
    if type(value) is not int or value < 0:
        raise ValueError(f"Укажи целое количество: {label}.")
    return value


class Train:
    def __init__(self):
        self.target_speed = 0
        self.moving = False
        self.doors = True
        self.wagons = 0
        self.passengers = 0
        self.distance = 0
        self.lights = False
        self.color = "green"
        self.name = ""
        self.number = ""
        self.model = ""
        self.wagon_type = "passenger"
        self.direction = 1

    # ── Движение ──────────────────────────────────────────────────────────
    def set_speed(self, value):
        self.target_speed = _number(value, 0, 200)
        if value == 0:
            self.moving = False
        _emit("set_speed", value=value)

    def go(self):
        if self.doors:
            raise ValueError("Сначала закрой двери: train.close_doors()")
        if self.target_speed <= 0:
            raise ValueError("Сначала установи скорость: train.set_speed(60)")
        self.moving = True
        _emit("go")

    def stop(self):
        self.moving = False
        _emit("stop")

    def travel(self, distance):
        if not self.moving:
            raise ValueError("Сначала начни движение: train.go()")
        distance = _number(distance, 0, 10000)
        self.distance += distance
        _emit("travel", distance=distance)

    def wait(self, seconds):
        seconds = _number(seconds, 0, 30)
        _emit("wait", seconds=seconds)

    def reverse(self):
        self.direction = -self.direction
        _emit("reverse", direction=self.direction)

    # ── Двери ─────────────────────────────────────────────────────────────
    def open_doors(self):
        if self.moving:
            raise ValueError("Сначала останови виртуальный поезд.")
        self.doors = True
        _emit("open_doors")

    def close_doors(self):
        self.doors = False
        _emit("close_doors")

    def doors_are_open(self):
        return self.doors

    # ── Пассажиры ──────────────────────────────────────────────────────────
    def get_capacity(self):
        return self.wagons * 60

    def board(self, count):
        count = _count(count, "пассажиров")
        if not self.doors or self.moving:
            raise ValueError("Для посадки открой двери на стоянке.")
        if self.passengers + count > self.get_capacity():
            raise ValueError(
                "В виртуальном поезде недостаточно мест. "
                f"Вместимость: {self.get_capacity()}."
            )
        self.passengers += count
        _emit("board", count=count)

    def drop_off(self, count):
        count = _count(count, "пассажиров")
        if not self.doors or self.moving:
            raise ValueError("Для высадки открой двери на стоянке.")
        if count > self.passengers:
            raise ValueError("В поезде столько пассажиров нет.")
        self.passengers -= count
        _emit("drop_off", count=count)

    def get_passengers(self):
        return self.passengers

    # ── Вагоны ─────────────────────────────────────────────────────────────
    def add_wagons(self, count=1):
        if self.moving:
            raise ValueError("Добавлять вагоны можно в режиме стоянки.")
        if type(count) is not int or count < 1:
            raise ValueError("Количество вагонов должно быть целым числом.")
        if self.wagons + count > 12:
            raise ValueError("В этой миссии доступно максимум 12 вагонов.")
        self.wagons += count
        _emit("add_wagons", count=count)

    def remove_wagons(self, count=1):
        if self.moving:
            raise ValueError("Убирать вагоны можно в режиме стоянки.")
        if type(count) is not int or count < 1:
            raise ValueError("Количество вагонов должно быть целым числом.")
        if count > self.wagons:
            raise ValueError("В составе столько вагонов нет.")
        self.wagons -= count
        if self.passengers > self.get_capacity():
            self.passengers = self.get_capacity()
        _emit("remove_wagons", count=count)

    def get_wagons(self):
        return self.wagons

    def set_wagon_type(self, value):
        allowed = ["passenger", "cargo", "tank", "platform"]
        if value not in allowed:
            raise ValueError("Тип вагона: passenger, cargo, tank или platform.")
        self.wagon_type = value
        _emit("set_wagon_type", value=value)

    # ── Внешний вид ────────────────────────────────────────────────────────
    def set_color(self, color):
        allowed = ["green", "red", "blue", "white", "black", "yellow", "orange", "silver"]
        if color not in allowed:
            raise ValueError("Выбери доступный цвет поезда.")
        self.color = color
        _emit("set_color", color=color)

    def set_name(self, name):
        self.name = str(name)[:40]
        _emit("set_name", value=self.name)

    def set_number(self, number):
        self.number = str(number)[:20]
        _emit("set_number", value=self.number)

    def set_model(self, model):
        self.model = str(model)[:60]
        _emit("set_model", value=self.model)

    # ── Звук и освещение ───────────────────────────────────────────────────
    def horn(self):
        _emit("horn")

    def lights_on(self):
        self.lights = True
        _emit("lights_on")

    def lights_off(self):
        self.lights = False
        _emit("lights_off")

    def announce(self, text):
        _emit("announce", text=str(text)[:200])

    # ── Информация ─────────────────────────────────────────────────────────
    def get_speed(self):
        return self.target_speed if self.moving else 0

    def get_distance(self):
        return self.distance

    def get_position(self):
        return self.distance * self.direction

    def is_moving(self):
        return self.moving


class World:
    def set_weather(self, weather):
        available = ["sunny", "rain", "snow", "fog"]
        if weather not in available:
            raise ValueError("Неизвестный тип погоды.")
        _emit("weather", value=weather)

    def set_time(self, time):
        available = ["day", "night", "sunset", "morning"]
        if time not in available:
            raise ValueError("Неизвестное время суток.")
        _emit("time", value=time)

    def set_location(self, location):
        available = ["city", "forest", "mountains", "station"]
        if location not in available:
            raise ValueError("Неизвестное место мира.")
        _emit("location", value=location)


class Station:
    def set_name(self, name):
        _emit("station_name", value=str(name)[:60])

    def announce(self, text):
        _emit("station_announce", text=str(text)[:200])

    def set_platform(self, number):
        _number(number, 1, 9)
        _emit("station_platform", value=number)

    def set_display(self, text):
        _emit("station_display", text=str(text)[:120])


train = Train()
world = World()
station = Station()


def export_events():
    return json.dumps(_events, ensure_ascii=False, allow_nan=False)


def reset_state():
    global train, world, station
    _events.clear()
    train = Train()
    world = World()
    station = Station()
