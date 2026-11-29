import json
import math
import os
import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw

BASE_DIR = "/home/user/NexoMessenger/samosbor-locksmith-mod"
RES_DIR = os.path.join(BASE_DIR, "src/main/resources")
ASSET_DIR = os.path.join(RES_DIR, "assets/samosbor_locksmith")
DATA_DIR = os.path.join(RES_DIR, "data")

for sub in [
    "textures/item", "textures/gui", "sounds", "blockstates",
    "models/item", "models/block", "lang"
]:
    os.makedirs(os.path.join(ASSET_DIR, sub), exist_ok=True)

for sub in [
    "samosbor_locksmith/loot_tables/blocks",
    "samosbor_locksmith/recipes",
    "minecraft/tags/blocks/mineable"
]:
    os.makedirs(os.path.join(DATA_DIR, sub), exist_ok=True)

# 1. Update lathe.json & terminal.json with ambientocclusion=false and render_type=minecraft:cutout
for mname in ("lathe.json", "terminal.json"):
    mpath = os.path.join(ASSET_DIR, "models/block", mname)
    with open(mpath, "r", encoding="utf-8") as f:
        mdata = json.load(f)
    mdata["ambientocclusion"] = False
    mdata["render_type"] = "minecraft:cutout"
    with open(mpath, "w", encoding="utf-8") as f:
        json.dump(mdata, f, indent=2)

# 2. Helper to draw crisp 16x16 pixel-art item icons from ASCII palette maps
def make_icon(grid, palette, out_name):
    assert len(grid) == 16 and all(len(row) == 16 for row in grid), f"Invalid 16x16 grid for {out_name}"
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    px = img.load()
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            if ch != ".":
                px[x, y] = palette[ch]
    img.save(os.path.join(ASSET_DIR, "textures/item", f"{out_name}.png"))
    return img

# Icon 1: БАТАРЕЯ ОТОПЛЕНИЯ (radiator.png) — Soviet cast-iron ribbed accordion radiator
radiator_grid = [
    "................",
    "................",
    "..OO..OO..OO....",
    ".OMHOOMHOOMHOOO.",
    ".OHMOOHMOOHMOOR.",
    ".OHSOOHSOOHSOOR.",
    ".OHSOOHSOOHSOOO.",
    ".OHSOOHSOOHSO...",
    ".OHSOOHSOOHSO...",
    ".OHSOOHSOOHSO...",
    ".OHSOOHSOOHSOOO.",
    ".OHMOOHMOOHMOOB.",
    ".OMHOOMHOOMHOOO.",
    "..OO..OO..OO....",
    "................",
    "................",
]
radiator_pal = {
    "O": (48, 52, 50, 255),     # dark cast-iron outline
    "H": (182, 186, 178, 255),  # painted cast-iron highlight
    "M": (146, 152, 142, 255),  # mid grey-greenish radiator iron
    "S": (108, 114, 106, 255),  # rib shadow
    "R": (176, 48, 42, 255),    # red bleed valve cap
    "B": (118, 92, 62, 255),    # brass bottom fitting
}
icon_radiator = make_icon(radiator_grid, radiator_pal, "radiator")

# Icon 2: ЛАМПА ОСВЕЩЕНИЯ (lamp.png) — Industrial factory cage ceiling/wall lamp
lamp_grid = [
    ".......OO.......",
    ".......MM.......",
    "......OOOO......",
    "....OOGGGGOO....",
    "...OGGGGGGGGO...",
    "..OOOOOOOOOOOO..",
    "...OYYWWWWYYO...",
    "...OYWWWWWWYO...",
    "....OOWWWWOO....",
    "....OCYYYYCO....",
    ".....OCYYCO.....",
    ".....OCCCCO.....",
    "......OOOO......",
    "................",
    "................",
    "................",
]
lamp_pal = {
    "O": (36, 40, 38, 255),     # dark iron outline
    "M": (110, 115, 112, 255),  # mount pipe
    "G": (74, 104, 73, 255),    # factory green enamel shade
    "W": (255, 250, 208, 255),  # bright glowing bulb core
    "Y": (242, 204, 96, 255),   # warm yellow glass glow
    "C": (132, 136, 130, 255),  # protective steel wire cage
}
icon_lamp = make_icon(lamp_grid, lamp_pal, "lamp")

# Icon 3: УНИТАЗ (toilet.png) — Crisp ceramic toilet with cistern tank & flush button
toilet_grid = [
    "................",
    "..OOOOOOO.......",
    "..OWWWWWBO......",
    "..OWSSSSWO......",
    "..OWWWWWWO......",
    "..OWWWWWWO......",
    "...OOWWOO.......",
    "...OOOOOOOOOO...",
    "...OWWWWWWWWWO..",
    "...OWWSSSSSSWO..",
    "...OWWWWWWWWWO..",
    "....OOWWWWWWOO..",
    ".....OWWWWWOO...",
    ".....OWSSSSO....",
    "....OOWWWWWOO...",
    "....OOOOOOOOO...",
]
toilet_pal = {
    "O": (54, 60, 64, 255),     # crisp ceramic dark outline
    "W": (236, 240, 242, 255),  # clean white porcelain
    "S": (188, 198, 204, 255),  # porcelain shading
    "B": (120, 148, 168, 255),  # chrome flush button
}
icon_toilet = make_icon(toilet_grid, toilet_pal, "toilet")

# Icon 4: ВОДОПРОВОДНАЯ ТРУБА (pipe.png) — Heavy flanged industrial pipe with red handwheel valve
pipe_grid = [
    "......RRRRR.....",
    ".....RROOORR....",
    "......RROORR....",
    "........OO......",
    ".OOOO..OOOO..OO.",
    ".OHMOOOOOOOOOMO.",
    ".OHHHHHHHHHHHMO.",
    ".OMMMMMMMMMMMMO.",
    ".OSSSSSSSSSSSSO.",
    ".OHMOOOOOOOOOMO.",
    ".OOOO.......OOO.",
    "................",
    "................",
    "................",
    "................",
    "................",
]
pipe_pal = {
    "O": (38, 42, 40, 255),     # dark steel outline
    "H": (166, 172, 164, 255),  # steel highlight
    "M": (124, 130, 122, 255),  # mid steel body
    "S": (86, 92, 86, 255),     # lower pipe shadow
    "R": (186, 42, 38, 255),    # red cast-iron gate valve wheel
}
icon_pipe = make_icon(pipe_grid, pipe_pal, "pipe")

# Icon 5: РАБОЧИЙ СТУЛ (chair.png) — Soviet workshop metal-frame chair with wood backrest & seat
chair_grid = [
    "................",
    "...OOOOOOOO.....",
    "...OWWWWWWO.....",
    "...OWDDDDWO.....",
    "...OOOOOOOO.....",
    "...OM....MO.....",
    "...OM....MO.....",
    "...OOOOOOOOOO...",
    "..OWWWWWWWWWWO..",
    "..OWDDDDDDDDWO..",
    "..OOOOOOOOOOOO..",
    "...OM......MO...",
    "...OMOOOOOOMO...",
    "...OM......MO...",
    "...OO......OO...",
    "................",
]
chair_pal = {
    "O": (40, 36, 32, 255),     # dark outline
    "W": (168, 118, 68, 255),   # warm plywood/wood highlight
    "D": (132, 88, 48, 255),    # darker wood grain
    "M": (118, 126, 120, 255),  # tubular steel frame legs
}
icon_chair = make_icon(chair_grid, chair_pal, "chair")

# 3. Generate 256x256 Industrial Lathe GUI Texture (lathe_gui.png)
gui = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
gd = ImageDraw.Draw(gui)

W, H = 176, 174
# Outer bevel window (Soviet factory sage-grey metal body)
gd.rectangle([0, 0, W - 1, H - 1], fill=(116, 126, 114, 255))
gd.line([(0, 0), (W - 2, 0)], fill=(168, 178, 165, 255))
gd.line([(0, 0), (0, H - 2)], fill=(168, 178, 165, 255))
gd.line([(1, 1), (W - 3, 1)], fill=(152, 162, 149, 255))
gd.line([(1, 1), (1, H - 3)], fill=(152, 162, 149, 255))
gd.line([(0, H - 1), (W - 1, H - 1)], fill=(48, 54, 47, 255))
gd.line([(W - 1, 0), (W - 1, H - 1)], fill=(48, 54, 47, 255))
gd.line([(1, H - 2), (W - 2, H - 2)], fill=(66, 74, 65, 255))
gd.line([(W - 2, 1), (W - 2, H - 2)], fill=(66, 74, 65, 255))

# Dark CRT/industrial recessed display panel at top (7..168, 17..78)
gd.rectangle([7, 17, 168, 78], fill=(24, 31, 25, 255))
gd.line([(7, 17), (168, 17)], fill=(14, 18, 14, 255))
gd.line([(7, 17), (7, 78)], fill=(14, 18, 14, 255))
gd.line([(7, 78), (168, 78)], fill=(148, 158, 146, 255))
gd.line([(168, 17), (168, 78)], fill=(148, 158, 146, 255))

def draw_slot_bevel(sx, sy, bg=(92, 98, 91, 255), highlight_border=False):
    # sx, sy is top-left of 16x16 item -> bevel is (sx-1..sx+16, sy-1..sy+16)
    if highlight_border:
        gd.rectangle([sx - 3, sy - 3, sx + 18, sy + 18], fill=(46, 86, 52, 255), outline=(82, 168, 92, 255))
    gd.rectangle([sx - 1, sy - 1, sx + 16, sy + 16], fill=bg)
    gd.line([(sx - 1, sy - 1), (sx + 15, sy - 1)], fill=(42, 46, 42, 255))
    gd.line([(sx - 1, sy - 1), (sx - 1, sy + 15)], fill=(42, 46, 42, 255))
    gd.line([(sx - 1, sy + 16), (sx + 16, sy + 16)], fill=(176, 184, 174, 255))
    gd.line([(sx + 16, sy - 1), (sx + 16, sy + 16)], fill=(176, 184, 174, 255))

# Order preview box at (14, 24)
draw_slot_bevel(14, 24, bg=(18, 24, 19, 255))

# Progress bar recessed track at (38, 46), size 96x10
gd.rectangle([38, 46, 133, 55], fill=(14, 18, 15, 255), outline=(56, 72, 58, 255))

# Output slot at (145, 39) with highlighted factory border!
draw_slot_bevel(145, 39, bg=(36, 46, 38, 255), highlight_border=True)

# Player inventory 3x9 slots at (8 + c*18, 92 + r*18)
for r in range(3):
    for c in range(9):
        draw_slot_bevel(8 + c * 18, 92 + r * 18)

# Hotbar 1x9 slots at (8 + c*18, 150)
for c in range(9):
    draw_slot_bevel(8 + c * 18, 150)

# Progress bar filled sprite at (0, 180), size 94x8 (bright phosphor green segmented bar!)
for px_x in range(94):
    for px_y in range(8):
        if px_x % 4 == 3:
            col = (34, 122, 46, 255)
        elif px_y <= 1:
            col = (112, 238, 122, 255)
        elif px_y >= 6:
            col = (42, 150, 56, 255)
        else:
            col = (68, 204, 82, 255)
        gui.putpixel((px_x, 180 + px_y), col)

gui.save(os.path.join(ASSET_DIR, "textures/gui/lathe_gui.png"))

# Create an icon+GUI inspection preview sheet so we visually verify every pixel!
sheet = Image.new("RGB", (900, 420), (24, 28, 25))
sd = ImageDraw.Draw(sheet)
for idx, (ic, name) in enumerate([
    (icon_radiator, "radiator"),
    (icon_lamp, "lamp"),
    (icon_toilet, "toilet"),
    (icon_pipe, "pipe"),
    (icon_chair, "chair"),
]):
    big = ic.resize((96, 96), Image.NEAREST)
    sheet.paste(big, (30 + idx * 115, 30), big)
    sd.rectangle([30 + idx * 115, 30, 126 + idx * 115, 126], outline=(80, 110, 84))

gui_crop = gui.crop((0, 0, 176, 174)).resize((352, 348), Image.NEAREST)
sheet.paste(gui_crop, (520, 30), gui_crop)
sheet.save("/tmp/icons_and_gui_check.png")

# 4. Synthesize realistic 1-channel MONO Ogg Vorbis Soviet Lathe Working Sound (lathe_work.ogg)
sr = 22050
dur = 1.06
n = int(sr * dur)
t = np.linspace(0, dur, n, endpoint=False)
rng = np.random.default_rng(42)

# Three-phase induction motor hum + harmonics (98 Hz, 196 Hz, 294 Hz)
motor = (
    0.22 * np.sin(2 * np.pi * 98.0 * t)
    + 0.14 * np.sin(2 * np.pi * 196.0 * t + 0.4)
    + 0.08 * np.sin(2 * np.pi * 294.0 * t + 1.1)
    + 0.05 * np.sin(2 * np.pi * 147.0 * t)
)

# Spindle chuck rhythmic mechanical rotation (6.0 revolutions/sec)
spindle_env = 0.72 + 0.28 * np.sin(2 * np.pi * 6.0 * t)

# Band-limited metallic cutting / turning friction (filtered via moving-average bandpass)
raw_noise = rng.normal(0.0, 1.0, n)
# High-pass minus very-high-pass -> warm metallic mid-band shaving sound
lp_hi = np.convolve(raw_noise, np.ones(6) / 6.0, mode="same")
lp_lo = np.convolve(raw_noise, np.ones(28) / 28.0, mode="same")
metal_cut = (lp_hi - lp_lo) * (0.20 * spindle_env)

wave = (motor * spindle_env + metal_cut).astype(np.float32)
# Normalize to comfortable pleasant volume (~0.48 peak) with smooth fade-in/out for seamless 1s pulsing
wave = wave / (np.max(np.abs(wave)) + 1e-6) * 0.46
fade_in = int(0.04 * sr)
fade_out = int(0.06 * sr)
wave[:fade_in] *= np.linspace(0.0, 1.0, fade_in, dtype=np.float32)
wave[-fade_out:] *= np.linspace(1.0, 0.0, fade_out, dtype=np.float32)

ogg_path = os.path.join(ASSET_DIR, "sounds/lathe_work.ogg")
sf.write(ogg_path, wave, sr, format="OGG", subtype="VORBIS")
ogg_info = sf.info(ogg_path)
print("Saved lathe_work.ogg:", ogg_info.format, ogg_info.subtype, "channels=", ogg_info.channels, "dur=", round(ogg_info.duration, 3))

# 5. Write sounds.json, blockstates, item models, lang files, loot tables, tags, recipes!
sounds_json = {
    "lathe_work": {
        "subtitle": "subtitles.samosbor_locksmith.lathe_work",
        "sounds": [
            {
                "name": "samosbor_locksmith:lathe_work",
                "stream": False,
                "volume": 0.85,
                "pitch": 1.0
            }
        ]
    }
}
with open(os.path.join(ASSET_DIR, "sounds.json"), "w", encoding="utf-8") as f:
    json.dump(sounds_json, f, indent=2, ensure_ascii=False)

for bname in ("terminal", "lathe"):
    # Note: model front is +Z (south), back is Z=0 (north)!
    # facing=south -> y=0, facing=west -> y=90, facing=north -> y=180, facing=east -> y=270
    bstate = {
        "variants": {
            "facing=south": {"model": f"samosbor_locksmith:block/{bname}", "y": 0},
            "facing=west":  {"model": f"samosbor_locksmith:block/{bname}", "y": 90},
            "facing=north": {"model": f"samosbor_locksmith:block/{bname}", "y": 180},
            "facing=east":  {"model": f"samosbor_locksmith:block/{bname}", "y": 270}
        }
    }
    with open(os.path.join(ASSET_DIR, f"blockstates/{bname}.json"), "w", encoding="utf-8") as f:
        json.dump(bstate, f, indent=2)

    imodel = {"parent": f"samosbor_locksmith:block/{bname}"}
    with open(os.path.join(ASSET_DIR, f"models/item/{bname}.json"), "w", encoding="utf-8") as f:
        json.dump(imodel, f, indent=2)

    loot = {
        "type": "minecraft:block",
        "pools": [
            {
                "rolls": 1.0,
                "bonus_rolls": 0.0,
                "entries": [{"type": "minecraft:item", "name": f"samosbor_locksmith:{bname}"}],
                "conditions": [{"condition": "minecraft:survives_explosion"}]
            }
        ]
    }
    with open(os.path.join(DATA_DIR, f"samosbor_locksmith/loot_tables/blocks/{bname}.json"), "w", encoding="utf-8") as f:
        json.dump(loot, f, indent=2)

for iname in ("radiator", "lamp", "toilet", "pipe", "chair"):
    imodel = {
        "parent": "minecraft:item/generated",
        "textures": {"layer0": f"samosbor_locksmith:item/{iname}"}
    }
    with open(os.path.join(ASSET_DIR, f"models/item/{iname}.json"), "w", encoding="utf-8") as f:
        json.dump(imodel, f, indent=2)

# Mineable with pickaxe tag
pickaxe_tag = {
    "replace": False,
    "values": [
        "samosbor_locksmith:terminal",
        "samosbor_locksmith:lathe"
    ]
}
with open(os.path.join(DATA_DIR, "minecraft/tags/blocks/mineable/pickaxe.json"), "w", encoding="utf-8") as f:
    json.dump(pickaxe_tag, f, indent=2)

# Optional survival crafting recipes for Terminal & Lathe
terminal_recipe = {
    "type": "minecraft:crafting_shaped",
    "pattern": ["III", "IGI", "IRI"],
    "key": {
        "I": {"item": "minecraft:iron_ingot"},
        "G": {"item": "minecraft:glass_pane"},
        "R": {"item": "minecraft:redstone"}
    },
    "result": {"item": "samosbor_locksmith:terminal", "count": 1}
}
lathe_recipe = {
    "type": "minecraft:crafting_shaped",
    "pattern": ["III", "ICI", "SSS"],
    "key": {
        "I": {"item": "minecraft:iron_ingot"},
        "C": {"item": "minecraft:crafting_table"},
        "S": {"item": "minecraft:smooth_stone"}
    },
    "result": {"item": "samosbor_locksmith:lathe", "count": 1}
}
with open(os.path.join(DATA_DIR, "samosbor_locksmith/recipes/terminal.json"), "w", encoding="utf-8") as f:
    json.dump(terminal_recipe, f, indent=2)
with open(os.path.join(DATA_DIR, "samosbor_locksmith/recipes/lathe.json"), "w", encoding="utf-8") as f:
    json.dump(lathe_recipe, f, indent=2)

# Lang files: ru_ru.json (primary) and en_us.json (Russian-friendly fallback so Russian names show even if client language wasn't switched yet!)
ru_lang = {
    "itemGroup.samosbor_locksmith": "Работа слесаря (Самосбор)",
    "block.samosbor_locksmith.terminal": "Цеховой терминал заказов",
    "block.samosbor_locksmith.lathe": "Слесарный токарный станок",
    "item.samosbor_locksmith.radiator": "Батарея отопления",
    "item.samosbor_locksmith.lamp": "Лампа освещения",
    "item.samosbor_locksmith.toilet": "Унитаз",
    "item.samosbor_locksmith.pipe": "Водопроводная труба",
    "item.samosbor_locksmith.chair": "Рабочий стул",
    "subtitles.samosbor_locksmith.lathe_work": "Работает слесарный станок",
    "container.samosbor_locksmith.lathe": "Слесарный станок"
}
with open(os.path.join(ASSET_DIR, "lang/ru_ru.json"), "w", encoding="utf-8") as f:
    json.dump(ru_lang, f, indent=2, ensure_ascii=False)
with open(os.path.join(ASSET_DIR, "lang/en_us.json"), "w", encoding="utf-8") as f:
    json.dump(ru_lang, f, indent=2, ensure_ascii=False)

print("All item icons, GUI texture, custom OGG sound, blockstates, loot tables, recipes, and lang files generated!")
