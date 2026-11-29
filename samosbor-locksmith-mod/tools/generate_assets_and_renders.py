import json
import math
import os
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

BASE_DIR = "/home/user/NexoMessenger/samosbor-locksmith-mod"
TEX_DIR = os.path.join(BASE_DIR, "src/main/resources/assets/samosbor_locksmith/textures/block")
MODEL_DIR = os.path.join(BASE_DIR, "src/main/resources/assets/samosbor_locksmith/models/block")
PREVIEW_DIR = os.path.join(BASE_DIR, "previews")

os.makedirs(TEX_DIR, exist_ok=True)
os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(PREVIEW_DIR, exist_ok=True)

rng = random.Random(1984)

def clamp(v):
    return max(0, min(255, int(round(v))))

def noisy_color(rgb, delta):
    d = rng.randint(-delta, delta)
    return (clamp(rgb[0] + d), clamp(rgb[1] + d), clamp(rgb[2] + d), 255)

def save_tex(name, img):
    path = os.path.join(TEX_DIR, f"{name}.png")
    img.save(path)
    return img

# ==============================================================================
# 1. GENERATE CRISP PIXEL-ART TEXTURES FOR LATHE & TERMINAL
# ==============================================================================
textures = {}

# --- LATHE TEXTURES ---
# 1) lathe_green (32x32): Weathered Soviet factory green with subtle rust & grime
img = Image.new("RGBA", (32, 32))
px = img.load()
for y in range(32):
    for x in range(32):
        base = [70, 98, 69]
        if y == 0 or x == 0:
            base = [84, 114, 82]  # subtle bevel highlight
        elif y == 31 or x == 31:
            base = [50, 72, 50]   # subtle bevel shadow
        elif y > 26 and rng.random() < 0.45:
            base = [68, 56, 40]   # oil/rust grime near bottom
        elif rng.random() < 0.10:
            base = [76, 66, 46]   # tiny paint oxidation fleck
        px[x, y] = noisy_color(base, 5)
textures["lathe_green"] = save_tex("lathe_green", img)

# 2) lathe_table_top (32x16): Wide green deck with rusty brown patches along front & center
img = Image.new("RGBA", (32, 16))
px = img.load()
for y in range(16):
    for x in range(32):
        base = [76, 108, 74]
        # Front lip & work zone rust wear (like Screenshot 1!)
        dist_front = 15 - y
        if dist_front <= 2 and (rng.random() < 0.65 or (8 <= x <= 26)):
            base = [96, 68, 42] if rng.random() < 0.6 else [78, 56, 36]
        elif 4 <= y <= 11 and 7 <= x <= 25 and rng.random() < 0.35:
            base = [86, 66, 44]
        elif 5 <= y <= 9 and 9 <= x <= 23:
            base = [46, 54, 44]  # dark oil pan under ways
        elif y == 0 or y == 15 or x == 0 or x == 31:
            base = [62, 82, 58]
        px[x, y] = noisy_color(base, 6)
textures["lathe_table_top"] = save_tex("lathe_table_top", img)

# 3) lathe_table_edge (32x8 -> 32x16): Rusty front apron lip of the workbench
img = Image.new("RGBA", (32, 16))
px = img.load()
for y in range(16):
    for x in range(32):
        if y < 3 or rng.random() < 0.45:
            base = [94, 67, 42]
        elif y > 12:
            base = [46, 62, 45]
        else:
            base = [68, 92, 65] if rng.random() < 0.55 else [82, 60, 39]
        px[x, y] = noisy_color(base, 6)
textures["lathe_table_edge"] = save_tex("lathe_table_edge", img)

# 4) lathe_step_rust (16x16): Green step shelf with vertical brown rust streaks (bottom-left of photo!)
img = Image.new("RGBA", (16, 16))
px = img.load()
rust_cols = {2, 5, 7, 10, 13}
for y in range(16):
    for x in range(16):
        if x in rust_cols and 1 <= y <= 13:
            base = [92, 64, 38]
        elif y in (0, 15):
            base = [58, 78, 56]
        else:
            base = [78, 110, 76]
        px[x, y] = noisy_color(base, 5)
textures["lathe_step_rust"] = save_tex("lathe_step_rust", img)

# 5) lathe_speed_chart (16x16): White/grey metal plaque in black frame with dark chart bars!
img = Image.new("RGBA", (16, 16))
px = img.load()
for y in range(16):
    for x in range(16):
        if x <= 1 or x >= 14 or y <= 1 or y >= 14:
            px[x, y] = noisy_color([18, 20, 18], 3)  # black border frame
        else:
            px[x, y] = noisy_color([168, 163, 154], 4)  # brushed pale grey plate
# Add dark chart blocks matching Screenshot 1
for (x0, y0, x1, y1, col) in [
    (6, 2, 10, 5, [30, 32, 30]),     # top dark block
    (5, 7, 10, 8, [120, 116, 108]),  # mid grey bar
    (5, 10, 10, 11, [24, 24, 24]),   # lower crisp black bar
    (3, 13, 5, 14, [24, 24, 24]),    # bottom corner tabs
    (11, 13, 13, 14, [24, 24, 24]),
]:
    for yy in range(y0, y1 + 1):
        for xx in range(x0, x1 + 1):
            px[xx, yy] = (col[0], col[1], col[2], 255)
textures["lathe_speed_chart"] = save_tex("lathe_speed_chart", img)

# 6) lathe_louver (32x16): Light-grey electrical vent plate with 2x5 dark slots (from bg_lathe.png!)
img = Image.new("RGBA", (32, 16))
px = img.load()
for y in range(16):
    for x in range(32):
        if x in (0, 31) or y in (0, 15):
            base = [88, 84, 78]
        else:
            base = [148, 142, 132]
        px[x, y] = noisy_color(base, 4)
# 5 columns x 2 rows of dark vent holes
for col_idx in range(5):
    sx = 3 + col_idx * 5 + (1 if col_idx >= 2 else 0)
    for sy in (4, 9):
        for yy in range(sy, sy + 3):
            for xx in range(sx, sx + 3):
                if xx < 30 and yy < 15:
                    px[xx, yy] = (28, 26, 24, 255)
# Corner bolts
for bx, by in [(2, 2), (29, 2), (2, 13), (29, 13)]:
    px[bx, by] = (62, 60, 56, 255)
textures["lathe_louver"] = save_tex("lathe_louver", img)

# 7) lathe_steel (16x16): Machined steel for chuck, rails, levers, handwheels
img = Image.new("RGBA", (16, 16))
px = img.load()
for y in range(16):
    for x in range(16):
        grain = -5 if y % 4 == 0 else (4 if y % 4 == 2 else 0)
        base = [132 + grain, 126 + grain, 118 + grain]
        if x == 0 or y == 0:
            base = [150, 144, 135]
        elif x == 15 or y == 15:
            base = [98, 93, 87]
        px[x, y] = noisy_color(base, 4)
textures["lathe_steel"] = save_tex("lathe_steel", img)

# 8) lathe_dark_steel (16x16): Darker cast steel / spindle / ways shadow
img = Image.new("RGBA", (16, 16))
px = img.load()
for y in range(16):
    for x in range(16):
        base = [84, 80, 74]
        if x in (0, 15) or y in (0, 15):
            base = [60, 57, 53]
        px[x, y] = noisy_color(base, 4)
textures["lathe_dark_steel"] = save_tex("lathe_dark_steel", img)

# 9) lathe_red_btn (16x16): Industrial red emergency/start button
img = Image.new("RGBA", (16, 16))
px = img.load()
for y in range(16):
    for x in range(16):
        if x in (0, 15) or y in (0, 15):
            base = [98, 18, 18]
        elif x <= 2 or y <= 2:
            base = [175, 42, 42]
        else:
            base = [142, 28, 28]
        px[x, y] = noisy_color(base, 3)
textures["lathe_red_btn"] = save_tex("lathe_red_btn", img)

# 10) lathe_black_grip (16x16): Black lever knob & spindle shadow ring
img = Image.new("RGBA", (16, 16))
px = img.load()
for y in range(16):
    for x in range(16):
        base = [22, 23, 24]
        if x == 3 and 2 <= y <= 12:
            base = [42, 44, 46]
        px[x, y] = noisy_color(base, 2)
textures["lathe_black_grip"] = save_tex("lathe_black_grip", img)

# 11) lathe_back_hatch (16x16): Rear motor inspection cover in matching Soviet factory style
img = Image.new("RGBA", (16, 16))
px = img.load()
for y in range(16):
    for x in range(16):
        if 2 <= x <= 13 and 2 <= y <= 13:
            if y in (5, 7, 9, 11) and 4 <= x <= 11:
                base = [32, 36, 32]  # cooling louvers
            else:
                base = [88, 92, 84]
        else:
            base = [62, 88, 61]
        px[x, y] = noisy_color(base, 4)
for bx, by in [(3, 3), (12, 3), (3, 12), (12, 12)]:
    px[bx, by] = (45, 45, 45, 255)
textures["lathe_back_hatch"] = save_tex("lathe_back_hatch", img)


# --- TERMINAL TEXTURES ---
# 1) terminal_screen (32x32): Black phosphor CRT with green pixel blocks + '+' in top-right!
img = Image.new("RGBA", (32, 32))
px = img.load()
for y in range(32):
    for x in range(32):
        # Subtle CRT scanline darkness
        scan = 2 if y % 2 == 0 else 0
        if x == 0 or x == 31 or y == 0 or y == 31:
            px[x, y] = (14, 18, 15, 255)
        else:
            px[x, y] = (6 + scan, 11 + scan, 7 + scan, 255)

# Glowing green '+' cross in top-right (exact match to Screenshot 2!)
plus_coords = [
    (26, 3), (27, 3), (26, 4), (27, 4),
    (24, 5), (25, 5), (26, 5), (27, 5), (28, 5), (29, 5),
    (26, 6), (27, 6), (26, 7), (27, 7)
]
for (cx, cy) in plus_coords:
    px[cx, cy] = (46, 168, 62, 255) if (cx == 27 and cy == 5) else (36, 138, 50, 255)

# Pixelated green CRT text clusters (matching the 4 upper rows + divider + lower row in Screenshot 2!)
def draw_crt_span(x0, x1, y0, y1, bright=False):
    col = (38, 142, 52, 255) if bright else (26, 104, 38, 255)
    for yy in range(y0, y1 + 1):
        for xx in range(x0, x1 + 1):
            if 2 <= xx <= 29 and 2 <= yy <= 29:
                px[xx, yy] = col

# Row 1 blocks
for (a, b, top) in [(3, 5, 5), (5, 6, 4), (8, 9, 4), (9, 10, 5), (12, 13, 4), (13, 15, 5), (16, 17, 5), (19, 20, 4), (19, 21, 5)]:
    draw_crt_span(a, b, top, 5, bright=(top == 4))
# Row 2 blocks
for (a, b, top) in [(4, 6, 8), (5, 7, 9), (8, 10, 8), (10, 11, 9), (12, 13, 8), (13, 14, 9), (16, 17, 9), (18, 19, 8), (19, 20, 9), (22, 23, 8), (21, 24, 9)]:
    draw_crt_span(a, b, top, 9, bright=(top == 8))
# Row 3 blocks
for (a, b, top) in [(4, 7, 13), (9, 10, 13), (12, 13, 12), (12, 15, 13), (16, 17, 13), (19, 20, 12), (18, 20, 13), (22, 23, 13), (24, 25, 13)]:
    draw_crt_span(a, b, top, 13, bright=(top == 12))
# Horizontal green divider bar!
draw_crt_span(5, 25, 17, 18, bright=False)
# Lower row blocks below divider
for (a, b, top) in [(5, 6, 21), (7, 9, 21), (11, 12, 21), (14, 15, 20), (13, 14, 21), (17, 18, 20), (20, 21, 20), (22, 23, 21)]:
    draw_crt_span(a, b, top, 21, bright=False)

textures["terminal_screen"] = save_tex("terminal_screen", img)

# 2) terminal_frame_dark (16x16): Heavy dark gunmetal outer frame
img = Image.new("RGBA", (16, 16))
px = img.load()
for y in range(16):
    for x in range(16):
        base = [38, 41, 39]
        if x == 0 or y == 0:
            base = [50, 54, 51]
        elif x == 15 or y == 15:
            base = [24, 26, 25]
        px[x, y] = noisy_color(base, 2)
textures["terminal_frame_dark"] = save_tex("terminal_frame_dark", img)

# 3) terminal_panel_grey (16x16): Mid-dark grey steel body panel
img = Image.new("RGBA", (16, 16))
px = img.load()
for y in range(16):
    for x in range(16):
        base = [54, 57, 53]
        if x in (0, 15) or y in (0, 15):
            base = [42, 45, 42]
        px[x, y] = noisy_color(base, 2)
textures["terminal_panel_grey"] = save_tex("terminal_panel_grey", img)

# 4) terminal_plate_light (32x16): Brushed light-grey aluminum plate on upper-right
img = Image.new("RGBA", (32, 16))
px = img.load()
for y in range(16):
    for x in range(32):
        grain = 3 if y % 3 == 0 else (-2 if y % 3 == 1 else 0)
        base = [148 + grain, 150 + grain, 143 + grain]
        if x == 0 or y == 0:
            base = [168, 170, 163]
        elif x == 31 or y == 15:
            base = [116, 118, 112]
        px[x, y] = noisy_color(base, 3)
textures["terminal_plate_light"] = save_tex("terminal_plate_light", img)

# 5) terminal_vent_sloped (32x16): Sloped ventilation louver strip (lower-right of terminal)
img = Image.new("RGBA", (32, 16))
px = img.load()
for y in range(16):
    for x in range(32):
        base = [76, 80, 76]
        if 2 <= x <= 29 and y in (3, 6, 9, 12):
            # Horizontal louver slots broken into 4 columns
            if x not in (8, 15, 22):
                base = [36, 39, 37]
        elif y == 0:
            base = [94, 98, 94]
        elif y == 15:
            base = [44, 47, 45]
        px[x, y] = noisy_color(base, 2)
textures["terminal_vent_sloped"] = save_tex("terminal_vent_sloped", img)

# 6) terminal_rod_steel (16x16): Vertical light-grey rack rods on far right
img = Image.new("RGBA", (16, 16))
px = img.load()
for y in range(16):
    for x in range(16):
        shade = int(16 * math.sin((x / 15.0) * math.pi))
        base = [122 + shade, 124 + shade, 118 + shade]
        px[x, y] = noisy_color(base, 2)
textures["terminal_rod_steel"] = save_tex("terminal_rod_steel", img)

# 7) terminal_clamp_black (16x16): Black angled clamp brackets on far right
img = Image.new("RGBA", (16, 16))
px = img.load()
for y in range(16):
    for x in range(16):
        base = [20, 22, 21]
        if y <= 1 or x == 0:
            base = [36, 39, 37]
        px[x, y] = noisy_color(base, 2)
textures["terminal_clamp_black"] = save_tex("terminal_clamp_black", img)

# 8) terminal_back_panel (32x32): Clean industrial rear housing for wall/floor placement
img = Image.new("RGBA", (32, 32))
px = img.load()
for y in range(32):
    for x in range(32):
        base = [42, 45, 43]
        if x in (0, 31) or y in (0, 31):
            base = [28, 30, 29]
        elif y in (5, 6, 25, 26) and 3 <= x <= 28:
            base = [68, 72, 69]  # horizontal wall-mounting rail bars
        elif 6 <= x <= 14 and 11 <= y <= 20 and y % 2 == 0:
            base = [22, 24, 23]  # rear cooling vents
        elif 19 <= x <= 26 and 12 <= y <= 17:
            base = [132, 134, 126] if (x not in (19, 26) and y not in (12, 17)) else [25, 25, 25]  # metal ID tag
        px[x, y] = noisy_color(base, 2)
textures["terminal_back_panel"] = save_tex("terminal_back_panel", img)

print(f"Generated {len(textures)} crisp pixel-art textures in {TEX_DIR}")

# ==============================================================================
# 2. HELPER TO BUILD VALID MINECRAFT 1.20.1 BLOCKBENCH JSON MODELS
# ==============================================================================
VALID_ANGLES = {-45, -22.5, 0, 22.5, 45}

def box(name, x1, y1, z1, x2, y2, z2, tex_all, face_overrides=None, rot=None):
    # Validate strict Minecraft 1.20.1 [-16, 32] bounds
    for v in (x1, y1, z1, x2, y2, z2):
        assert -16.0 <= v <= 32.0, f"Element {name} coordinate {v} out of [-16, 32]!"
    assert x1 < x2 and y1 < y2 and z1 < z2, f"Invalid box dims in {name}: {x1,y1,z1} -> {x2,y2,z2}"

    dx = min(16.0, max(1.0, x2 - x1))
    dy = min(16.0, max(1.0, y2 - y1))
    dz = min(16.0, max(1.0, z2 - z1))

    faces = {
        "north": {"uv": [0, 0, dx, dy], "texture": f"#{tex_all}"},
        "south": {"uv": [0, 0, dx, dy], "texture": f"#{tex_all}"},
        "east":  {"uv": [0, 0, dz, dy], "texture": f"#{tex_all}"},
        "west":  {"uv": [0, 0, dz, dy], "texture": f"#{tex_all}"},
        "up":    {"uv": [0, 0, dx, dz], "texture": f"#{tex_all}"},
        "down":  {"uv": [0, 0, dx, dz], "texture": f"#{tex_all}"},
    }
    if face_overrides:
        for f_name, spec in face_overrides.items():
            if isinstance(spec, str):
                faces[f_name]["texture"] = f"#{spec}"
            elif isinstance(spec, dict):
                faces[f_name].update(spec)

    el = {
        "name": name,
        "from": [round(x1, 3), round(y1, 3), round(z1, 3)],
        "to":   [round(x2, 3), round(y2, 3), round(z2, 3)],
        "faces": faces
    }
    if rot:
        axis, angle, origin = rot
        assert axis in ("x", "y", "z"), f"Invalid axis {axis}"
        assert angle in VALID_ANGLES, f"Invalid Minecraft JSON angle {angle} in {name}"
        el["rotation"] = {
            "origin": [round(origin[0], 3), round(origin[1], 3), round(origin[2], 3)],
            "axis": axis,
            "angle": angle
        }
    return el

# Note on Minecraft orientation:
# Standard block model front face in blockstates (facing=north) faces NORTH (Z=0),
# or we make FRONT face SOUTH (Z=16, +Z towards viewer) and set blockstate rotation accordingly!
# Making FRONT = +Z (south) means X=-8 is LEFT, X=+24 is RIGHT, Y=0..25 is UP, Z=16 is FRONT!
# That matches standard right-handed 3D screen space (+X right, +Y up, +Z toward camera)!
# And in Forge blockstates: facing=south -> y=180 or facing=north -> y=180 so placed block always faces player!

# ==============================================================================
# 3. BUILD LATHE 3D MODEL (lathe.json) — 2 blocks wide [-8..24], 1 block deep [0..16]
# ==============================================================================
lathe_elements = [
    # --- LOWER CABINET & PEDESTAL LEGS (Y = 0..10) ---
    # Left cabinet leg
    box("left_pedestal", -6, 0, 2, 9, 10, 14, "green", {
        "north": {"uv": [0, 0, 15, 10], "texture": "#back_hatch"}
    }),
    # Recessed electrical louver panel on front of left pedestal (from bg_lathe.png!)
    box("front_louver_plate", -4, 3.5, 13.6, 8, 9, 14.4, "steel", {
        "south": {"uv": [0, 0, 16, 16], "texture": "#louver"}
    }),
    # Protruding rusty green foot step / lower shelf at front-left (from foreground photo!)
    box("front_foot_step", -4.5, 0, 13.5, 7.5, 2.8, 16, "green", {
        "up": {"uv": [0, 0, 16, 16], "texture": "#step_rust"},
        "south": {"uv": [0, 8, 16, 16], "texture": "#table_edge"}
    }),
    # Right pedestal cabinet leg
    box("right_pedestal", 12, 0, 2, 22, 10, 14, "green"),
    # Center recessed under-bed brace & rear motor housing
    box("center_under_brace", 8.5, 3, 3, 12.5, 10, 13, "dark_steel"),
    box("rear_motor_box", -4, 1, 0.5, 4, 8, 2.2, "dark_steel"),

    # --- MAIN WIDE WORKBENCH / CHIP TRAY DECK (Y = 10..12.8) ---
    box("main_table_deck", -8, 10, 0, 24, 12.6, 16, "green", {
        "up":    {"uv": [0, 0, 16, 16], "texture": "#table_top"},
        "south": {"uv": [0, 0, 16, 6],  "texture": "#table_edge"},
        "north": {"uv": [0, 0, 16, 6],  "texture": "#table_edge"},
        "west":  {"uv": [0, 0, 16, 6],  "texture": "#table_edge"},
        "east":  {"uv": [0, 0, 16, 6],  "texture": "#table_edge"},
    }),
    # Raised inner bed plinth under guideways
    box("bed_plinth", 2, 12.6, 4.5, 21.5, 13.5, 11.5, "green"),

    # --- HEADSTOCK (ПЕРЕДНЯЯ БАБКА, Left side X = -7..3.5, Y = 12.6..24.5) ---
    box("headstock_main", -7, 12.6, 2, 3.2, 24.5, 14, "green"),
    # Speed chart white/grey plaque in black frame on front of headstock!
    box("speed_chart_panel", -3.2, 17.2, 13.7, 1.8, 23.6, 14.35, "black_grip", {
        "south": {"uv": [0, 0, 16, 16], "texture": "#speed_chart"}
    }),
    # Protruding 3D square RED button below speed chart!
    box("red_start_button", -2.0, 14.0, 13.8, 0.6, 16.5, 15.1, "red_btn"),

    # Left side gear-shift levers on headstock (visible on far left of Screenshot 1!)
    # Upper T-handle steel lever rising up-left on back-left of headstock
    box("lever_upper_mount", -8.0, 17.5, 7.2, -6.8, 19.0, 8.8, "dark_steel"),
    box("lever_upper_shaft", -9.5, 17.8, 7.4, -7.8, 22.2, 8.6, "steel", rot=("z", 22.5, (-7.5, 18.2, 8.0))),
    box("lever_upper_tbar",  -10.8, 21.6, 6.4, -8.2, 22.9, 9.6, "steel", rot=("z", 22.5, (-7.5, 18.2, 8.0))),
    # Lower front-left angled steel lever angling down-left with black cap at upper end!
    box("lever_lower_mount", -8.2, 14.8, 11.0, -6.8, 16.2, 12.4, "dark_steel"),
    box("lever_lower_arm",   -9.4, 13.8, 11.2, -7.8, 18.2, 12.4, "steel", rot=("z", -22.5, (-8.4, 16.0, 11.8))),
    box("lever_lower_black_knob", -9.6, 17.6, 11.0, -7.6, 19.2, 12.6, "black_grip", rot=("z", -22.5, (-8.4, 16.0, 11.8))),

    # --- SPINDLE & 3D CHUCK (ТОКАРНЫЙ ПАТРОН, X = 3.2..7.8, centered at Y=18.8, Z=8.0) ---
    # Black spindle bearing ring on right wall of headstock
    box("spindle_black_collar", 3.0, 15.8, 5.0, 3.6, 21.8, 11.0, "black_grip"),
    # Steel spindle neck shaft
    box("spindle_shaft", 3.5, 17.0, 6.2, 5.3, 20.6, 9.8, "dark_steel"),
    # Large 3D octagonal chuck body (2 overlapping boxes at 0 deg and 45 deg around X axis!)
    box("chuck_body_a", 5.2, 15.4, 4.6, 7.4, 22.2, 11.4, "steel"),
    box("chuck_body_b", 5.25, 15.4, 4.6, 7.35, 22.2, 11.4, "steel", rot=("x", 45, (6.3, 18.8, 8.0))),
    # Protruding 3D clamping jaws on right face of chuck
    box("chuck_jaw_top",    7.2, 19.8, 7.2, 8.3, 21.6, 8.8, "dark_steel"),
    box("chuck_jaw_front",  7.2, 17.2, 9.2, 8.3, 18.8, 10.8, "dark_steel"),
    box("chuck_jaw_back",   7.2, 17.2, 5.2, 8.3, 18.8, 6.8, "dark_steel"),

    # --- STEEL GUIDEWAYS & LEADSCREW (НАПРАВЛЯЮЩИЕ СТАНИНЫ, X = 3.2..21.2) ---
    box("guide_rail_front", 3.2, 13.5, 9.6, 21.2, 14.5, 11.0, "steel"),
    box("guide_rail_back",  3.2, 13.5, 5.0, 21.2, 14.5, 6.4,  "steel"),
    box("leadscrew_rod",    3.2, 12.9, 11.3, 21.0, 13.6, 12.0, "dark_steel"),

    # --- CARRIAGE, APRON & CROSS HANDWHEEL (СУППОРТ, X = 9.2..13.8) ---
    # Green carriage saddle & front apron
    box("carriage_apron", 9.2, 13.0, 10.8, 13.8, 16.5, 12.6, "green"),
    box("carriage_saddle", 9.4, 14.4, 4.8, 13.6, 15.8, 11.4, "green"),
    # Machined steel cross-slide & square toolpost on top (exact match to photo!)
    box("toolpost_slide", 9.8, 15.8, 6.0, 13.2, 18.6, 10.6, "steel"),
    box("toolpost_clamp", 10.3, 18.6, 6.8, 12.7, 19.6, 9.6, "dark_steel"),
    # White/grey 'X' cross handwheel on front of apron (seen clearly in bg_lathe.png!)
    box("apron_wheel_hub", 11.0, 13.9, 12.5, 12.0, 14.9, 13.3, "dark_steel"),
    box("apron_wheel_spoke_a", 9.9, 14.0, 13.0, 13.1, 14.8, 13.5, "steel", rot=("z", 45, (11.5, 14.4, 13.2))),
    box("apron_wheel_spoke_b", 9.9, 14.0, 13.0, 13.1, 14.8, 13.5, "steel", rot=("z", -45, (11.5, 14.4, 13.2))),

    # --- TAILSTOCK (ЗАДНЯЯ БАБКА, Right side X = 15.2..21.5) ---
    # Stepped green tailstock base & overhanging upper body (exact profile from photo!)
    box("tailstock_base", 16.8, 14.4, 5.4, 21.0, 17.6, 10.6, "green"),
    box("tailstock_upper", 15.4, 17.4, 5.2, 21.4, 21.2, 10.8, "green"),
    # Left protruding steel quill barrel + tapered dead center pointing toward chuck!
    box("tailstock_quill", 13.6, 18.0, 6.8, 15.5, 20.2, 9.2, "steel"),
    box("tailstock_center_tip", 12.6, 18.6, 7.4, 13.7, 19.6, 8.6, "dark_steel"),
    # Right protruding 3D spoked steel handwheel!
    box("tailstock_wheel_shaft", 21.3, 18.7, 7.4, 22.5, 19.9, 8.6, "dark_steel"),
    box("tailstock_wheel_spoke1", 22.3, 16.4, 7.5, 23.1, 22.2, 8.5, "steel", rot=("x", 22.5, (22.7, 19.3, 8.0))),
    box("tailstock_wheel_spoke2", 22.3, 18.8, 5.1, 23.1, 19.8, 10.9, "steel", rot=("x", 22.5, (22.7, 19.3, 8.0))),
]

lathe_model = {
    "credit": "Original 3D model created from scratch for Samosbor Locksmith Mod (MC 1.20.1 Forge)",
    "ambientocclusion": True,
    "texture_size": [16, 16],
    "textures": {
        "particle":    "samosbor_locksmith:block/lathe_green",
        "green":       "samosbor_locksmith:block/lathe_green",
        "table_top":   "samosbor_locksmith:block/lathe_table_top",
        "table_edge":  "samosbor_locksmith:block/lathe_table_edge",
        "step_rust":   "samosbor_locksmith:block/lathe_step_rust",
        "speed_chart": "samosbor_locksmith:block/lathe_speed_chart",
        "louver":      "samosbor_locksmith:block/lathe_louver",
        "steel":       "samosbor_locksmith:block/lathe_steel",
        "dark_steel":  "samosbor_locksmith:block/lathe_dark_steel",
        "red_btn":     "samosbor_locksmith:block/lathe_red_btn",
        "black_grip":  "samosbor_locksmith:block/lathe_black_grip",
        "back_hatch":  "samosbor_locksmith:block/lathe_back_hatch",
    },
    "display": {
        "gui": {"rotation": [25, -145, 0], "translation": [-2.2, -1.0, 0], "scale": [0.42, 0.42, 0.42]},
        "ground": {"rotation": [0, 0, 0], "translation": [-2, 2, 0], "scale": [0.25, 0.25, 0.25]},
        "fixed": {"rotation": [0, 180, 0], "translation": [2.5, -1, 0], "scale": [0.45, 0.45, 0.45]},
        "thirdperson_righthand": {"rotation": [75, 45, 0], "translation": [0, 2.5, 0], "scale": [0.28, 0.28, 0.28]},
        "firstperson_righthand": {"rotation": [0, 135, 0], "translation": [0, 2, 0], "scale": [0.30, 0.30, 0.30]}
    },
    "elements": lathe_elements
}

with open(os.path.join(MODEL_DIR, "lathe.json"), "w", encoding="utf-8") as f:
    json.dump(lathe_model, f, indent=2)


# ==============================================================================
# 4. BUILD TERMINAL 3D MODEL (terminal.json) — 2 blocks wide [-8..24], wall-flush
# ==============================================================================
# Placed flush toward back (Z = 0..6.5) so it mounts cleanly against factory walls
# or stands neatly as an industrial console! Front faces +Z (Z ~ 5.5..7.2).
terminal_elements = [
    # --- MAIN REAR HOUSING CABINET (X = -8..24, Y = 0..22, Z = 0..4.8) ---
    box("rear_cabinet_left",  -8, 0, 0, 10, 22, 4.8, "panel_grey", {
        "north": {"uv": [0, 0, 16, 16], "texture": "#back_panel"}
    }),
    box("rear_cabinet_right", 10, 0, 0, 20.2, 22, 4.8, "panel_grey", {
        "north": {"uv": [0, 0, 12, 16], "texture": "#back_panel"}
    }),
    box("rear_rack_backing", 20.2, 0, 0, 24, 22, 3.2, "frame_dark", {
        "north": {"uv": [12, 0, 16, 16], "texture": "#back_panel"}
    }),

    # --- OUTER DARK GUNMETAL BEVEL FRAME (top lip, bottom sill, left post, center post) ---
    box("frame_top_bar",    -8, 20.6, 0, 24, 22.2, 6.4, "frame_dark"),
    box("frame_bottom_bar", -8, 0.0,  0, 20.4, 1.8, 6.4, "frame_dark"),
    box("frame_left_post",  -8, 1.8,  0, -6.2, 20.6, 6.4, "frame_dark"),
    box("frame_mid_post",    9.2, 1.8, 4.6, 10.6, 20.6, 6.0, "clamp_black"),

    # --- RECESSED CRT MONITOR SECTION (Left half X = -6.2..9.2, Y = 1.8..20.6) ---
    # Black inner bezel step around screen
    box("crt_bezel_top",    -6.2, 19.2, 4.6, 9.2, 20.6, 5.8, "clamp_black"),
    box("crt_bezel_bottom", -6.2, 1.8,  4.6, 9.2, 3.0,  5.8, "clamp_black"),
    box("crt_bezel_left",   -6.2, 3.0,  4.6, -4.8, 19.2, 5.8, "clamp_black"),
    box("crt_bezel_right",   8.0, 3.0,  4.6, 9.2, 19.2, 5.8, "clamp_black"),
    # Deep recessed phosphor CRT glass screen (with glowing green pixels & '+' cross!)
    box("crt_glass_screen", -4.8, 3.0, 4.2, 8.0, 19.2, 5.0, "screen", {
        "south": {"uv": [0, 0, 16, 16], "texture": "#screen"}
    }),

    # --- MIDDLE-RIGHT CONTROL & LOUVER PANEL (X = 11.0..20.2) ---
    # Upper protruding brushed light-grey rectangular plate (exact match to Screenshot 2!)
    box("upper_light_plate", 12.2, 15.0, 4.6, 20.0, 19.8, 6.3, "plate_light", {
        "south": {"uv": [0, 0, 16, 16], "texture": "#plate_light"}
    }),
    # Two small grey connector brackets bridging left from light plate to center bezel!
    box("plate_tab_upper", 10.5, 18.0, 4.7, 12.3, 19.1, 5.8, "plate_light"),
    box("plate_tab_lower", 10.5, 15.7, 4.7, 12.3, 16.8, 5.8, "plate_light"),

    # Lower 3D sloped console & ventilation louver panel (exact match to Screenshot 2!)
    box("lower_console_base", 11.0, 1.8, 4.6, 20.2, 6.4, 6.5, "frame_dark"),
    box("lower_vent_sloped",  11.0, 5.8, 4.7, 20.2, 9.6, 6.5, "vent_sloped", {
        "south": {"uv": [0, 0, 16, 16], "texture": "#vent_sloped"},
        "up":    {"uv": [0, 0, 16, 8],  "texture": "#vent_sloped"}
    }, rot=("x", -22.5, (15.6, 7.5, 5.6))),

    # --- FAR-RIGHT VERTICAL 4-ROD & BLACK CLAMP RACK (X = 20.2..24.0) ---
    # 4 vertical light-grey steel rods running top-to-bottom!
    box("rack_rod_1", 20.45, 0.5, 3.8, 21.05, 20.6, 4.8, "rod_steel"),
    box("rack_rod_2", 21.35, 0.5, 3.8, 21.95, 20.6, 4.8, "rod_steel"),
    box("rack_rod_3", 22.25, 0.5, 3.8, 22.85, 20.6, 4.8, "rod_steel"),
    box("rack_rod_4", 23.15, 0.5, 3.8, 23.75, 20.6, 4.8, "rod_steel"),

    # 4 protruding black angled clamp brackets across the 4 rods!
    box("rack_clamp_1", 20.2, 16.0, 3.6, 24.0, 19.2, 6.3, "clamp_black", rot=("x", 22.5, (22.1, 17.6, 5.0))),
    box("rack_clamp_2", 20.2, 11.2, 3.6, 24.0, 14.4, 6.3, "clamp_black", rot=("x", 22.5, (22.1, 12.8, 5.0))),
    box("rack_clamp_3", 20.2,  6.4, 3.6, 24.0,  9.6, 6.3, "clamp_black", rot=("x", 22.5, (22.1,  8.0, 5.0))),
    box("rack_clamp_4", 20.2,  1.6, 3.6, 24.0,  4.8, 6.3, "clamp_black", rot=("x", 22.5, (22.1,  3.2, 5.0))),
]

terminal_model = {
    "credit": "Original 3D model created from scratch for Samosbor Locksmith Mod (MC 1.20.1 Forge)",
    "ambientocclusion": True,
    "texture_size": [16, 16],
    "textures": {
        "particle":    "samosbor_locksmith:block/terminal_frame_dark",
        "screen":      "samosbor_locksmith:block/terminal_screen",
        "frame_dark":  "samosbor_locksmith:block/terminal_frame_dark",
        "panel_grey":  "samosbor_locksmith:block/terminal_panel_grey",
        "plate_light": "samosbor_locksmith:block/terminal_plate_light",
        "vent_sloped": "samosbor_locksmith:block/terminal_vent_sloped",
        "rod_steel":   "samosbor_locksmith:block/terminal_rod_steel",
        "clamp_black": "samosbor_locksmith:block/terminal_clamp_black",
        "back_panel":  "samosbor_locksmith:block/terminal_back_panel",
    },
    "display": {
        "gui": {"rotation": [20, -150, 0], "translation": [-2.2, -0.5, 0], "scale": [0.44, 0.44, 0.44]},
        "ground": {"rotation": [0, 0, 0], "translation": [-2, 2, 0], "scale": [0.25, 0.25, 0.25]},
        "fixed": {"rotation": [0, 180, 0], "translation": [2.5, -0.5, -2], "scale": [0.46, 0.46, 0.46]},
        "thirdperson_righthand": {"rotation": [75, 45, 0], "translation": [0, 2.5, 0], "scale": [0.28, 0.28, 0.28]},
        "firstperson_righthand": {"rotation": [0, 135, 0], "translation": [0, 2, 0], "scale": [0.30, 0.30, 0.30]}
    },
    "elements": terminal_elements
}

with open(os.path.join(MODEL_DIR, "terminal.json"), "w", encoding="utf-8") as f:
    json.dump(terminal_model, f, indent=2)

print(f"Saved valid Minecraft 1.20.1 3D JSON models: lathe.json ({len(lathe_elements)} cuboids), terminal.json ({len(terminal_elements)} cuboids)")

# ==============================================================================
# 5. TRUE 3D Z-BUFFER SOFTWARE RENDERER FOR MINECRAFT .JSON BLOCK MODELS
# ==============================================================================
def load_model_textures(model_json):
    tex_map = {}
    for k, ref in model_json["textures"].items():
        short = ref.split("/")[-1]
        arr = np.array(Image.open(os.path.join(TEX_DIR, f"{short}.png")).convert("RGBA"), dtype=np.float32)
        tex_map[f"#{k}"] = arr
    return tex_map

def rot_matrix(axis, deg):
    r = math.radians(deg)
    c, s = math.cos(r), math.sin(r)
    if axis == "x":
        return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], dtype=np.float32)
    elif axis == "y":
        return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], dtype=np.float32)
    else:
        return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], dtype=np.float32)

def extract_quads(model_json, tex_map):
    quads = []
    for el in model_json["elements"]:
        x1, y1, z1 = el["from"]
        x2, y2, z2 = el["to"]
        # Define 6 faces: corners in CCW order when looking at outer face, plus UV mapping (u0,v0)->(u1,v1)
        face_defs = {
            "south": ([(x1,y2,z2), (x1,y1,z2), (x2,y1,z2), (x2,y2,z2)], 0.92),
            "north": ([(x2,y2,z1), (x2,y1,z1), (x1,y1,z1), (x1,y2,z1)], 0.80),
            "east":  ([(x2,y2,z2), (x2,y1,z2), (x2,y1,z1), (x2,y2,z1)], 0.74),
            "west":  ([(x1,y2,z1), (x1,y1,z1), (x1,y1,z2), (x1,y2,z2)], 0.78),
            "up":    ([(x1,y2,z1), (x1,y2,z2), (x2,y2,z2), (x2,y2,z1)], 1.00),
            "down":  ([(x1,y1,z2), (x1,y1,z1), (x2,y1,z1), (x2,y1,z2)], 0.55),
        }
        R = None
        origin = None
        if "rotation" in el:
            origin = np.array(el["rotation"]["origin"], dtype=np.float32)
            R = rot_matrix(el["rotation"]["axis"], el["rotation"]["angle"])

        for fname, fspec in el["faces"].items():
            pts_raw, base_shade = face_defs[fname]
            pts = np.array(pts_raw, dtype=np.float32)
            if R is not None:
                pts = (pts - origin) @ R.T + origin
            u0, v0, u1, v1 = fspec["uv"]
            uvs = np.array([(u0, v0), (u0, v1), (u1, v1), (u1, v0)], dtype=np.float32) / 16.0
            tex_arr = tex_map[fspec["texture"]]
            emissive = (fspec["texture"] == "#screen")
            quads.append((pts, uvs, tex_arr, base_shade, emissive))
    return quads

def render_model_view(model_json, yaw_deg, pitch_deg, width=720, height=540, fov_scale=18.5, target=(8.0, 11.5, 6.0), cam_dist=42.0, bg_color=(26, 29, 28)):
    tex_map = load_model_textures(model_json)
    quads = extract_quads(model_json, tex_map)

    yaw = math.radians(yaw_deg)
    pitch = math.radians(pitch_deg)
    # Camera position orbiting around target
    cx = target[0] + cam_dist * math.sin(yaw) * math.cos(pitch)
    cy = target[1] + cam_dist * math.sin(pitch)
    cz = target[2] + cam_dist * math.cos(yaw) * math.cos(pitch)
    cam_pos = np.array([cx, cy, cz], dtype=np.float32)
    tgt = np.array(target, dtype=np.float32)

    fwd = tgt - cam_pos
    fwd /= np.linalg.norm(fwd)
    up_world = np.array([0, 1, 0], dtype=np.float32)
    right = np.cross(fwd, up_world)
    right /= np.linalg.norm(right)
    up = np.cross(right, fwd)

    # Light direction for directional shading (Minecraft-like crisp directional light)
    light_dir = np.array([0.35, 0.78, 0.52], dtype=np.float32)
    light_dir /= np.linalg.norm(light_dir)

    color_buf = np.zeros((height, width, 3), dtype=np.uint8)
    color_buf[:, :] = bg_color
    # Add subtle floor grid / studio vignette to make 3D depth unmistakable
    z_buf = np.full((height, width), 1e9, dtype=np.float32)

    focal = min(width, height) * (fov_scale / 16.0)

    def raster_tri(p0, p1, p2, uv0, uv1, uv2, tex, shade, emissive):
        # View space coordinates
        v0 = p0 - cam_pos
        v1 = p1 - cam_pos
        v2 = p2 - cam_pos
        z0 = float(np.dot(v0, fwd))
        z1 = float(np.dot(v1, fwd))
        z2 = float(np.dot(v2, fwd))
        if z0 <= 1.0 or z1 <= 1.0 or z2 <= 1.0:
            return

        sx0 = width * 0.5 + float(np.dot(v0, right)) / z0 * focal
        sy0 = height * 0.5 - float(np.dot(v0, up)) / z0 * focal
        sx1 = width * 0.5 + float(np.dot(v1, right)) / z1 * focal
        sy1 = height * 0.5 - float(np.dot(v1, up)) / z1 * focal
        sx2 = width * 0.5 + float(np.dot(v2, right)) / z2 * focal
        sy2 = height * 0.5 - float(np.dot(v2, up)) / z2 * focal

        # Backface cull in screen space
        area = (sx1 - sx0) * (sy2 - sy0) - (sy1 - sy0) * (sx2 - sx0)
        if area >= 0:
            return

        min_x = max(0, int(math.floor(min(sx0, sx1, sx2))))
        max_x = min(width - 1, int(math.ceil(max(sx0, sx1, sx2))))
        min_y = max(0, int(math.floor(min(sy0, sy1, sy2))))
        max_y = min(height - 1, int(math.ceil(max(sy0, sy1, sy2))))
        if min_x > max_x or min_y > max_y:
            return

        xs = np.arange(min_x, max_x + 1, dtype=np.float32) + 0.5
        ys = np.arange(min_y, max_y + 1, dtype=np.float32) + 0.5
        gx, gy = np.meshgrid(xs, ys)

        w0 = ((sx1 - sx2) * (gy - sy2) - (sy1 - sy2) * (gx - sx2)) / ((sx1 - sx2) * (sy0 - sy2) - (sy1 - sy2) * (sx0 - sx2) + 1e-12)
        w1 = ((sx2 - sx0) * (gy - sy0) - (sy2 - sy0) * (gx - sx0)) / ((sx2 - sx0) * (sy1 - sy0) - (sy2 - sy0) * (sx1 - sx0) + 1e-12)
        w2 = 1.0 - w0 - w1

        mask = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not np.any(mask):
            return

        inv_z0, inv_z1, inv_z2 = 1.0 / z0, 1.0 / z1, 1.0 / z2
        inv_z = w0 * inv_z0 + w1 * inv_z1 + w2 * inv_z2
        depth = 1.0 / inv_z

        sub_z = z_buf[min_y:max_y + 1, min_x:max_x + 1]
        vis = mask & (depth < sub_z)
        if not np.any(vis):
            return

        # Perspective-correct UV interpolation + NEAREST pixel-art sampling!
        u = (w0 * (uv0[0] * inv_z0) + w1 * (uv1[0] * inv_z1) + w2 * (uv2[0] * inv_z2)) * depth
        v = (w0 * (uv0[1] * inv_z0) + w1 * (uv1[1] * inv_z1) + w2 * (uv2[1] * inv_z2)) * depth

        th, tw = tex.shape[0], tex.shape[1]
        tx = np.clip((u * tw).astype(np.int32), 0, tw - 1)
        ty = np.clip((v * th).astype(np.int32), 0, th - 1)

        sampled = tex[ty[vis], tx[vis]]
        if emissive:
            # Keep glowing green phosphor pixels bright even on vertical face!
            is_green = sampled[:, 1] > 45
            lit = np.empty((sampled.shape[0], 3), dtype=np.uint8)
            lit[~is_green] = np.clip(sampled[~is_green, :3] * shade, 0, 255).astype(np.uint8)
            lit[is_green]  = np.clip(sampled[is_green, :3] * 1.18, 0, 255).astype(np.uint8)
        else:
            lit = np.clip(sampled[:, :3] * shade, 0, 255).astype(np.uint8)

        sub_z[vis] = depth[vis]
        sub_col = color_buf[min_y:max_y + 1, min_x:max_x + 1]
        sub_col[vis] = lit

    # Draw subtle floor tile reference plane (Y = -0.02) so 2-block scale is visible
    floor_tex = np.zeros((32, 32, 4), dtype=np.float32)
    for fy in range(32):
        for fx in range(32):
            c = 44 if ((fx // 8 + fy // 8) % 2 == 0) else 38
            if fx % 16 == 0 or fy % 16 == 0:
                c = 54  # 1-block boundary lines
            floor_tex[fy, fx] = [c, c + 1, c - 1, 255]
    fp = np.array([(-12, -0.05, -4), (-12, -0.05, 22), (28, -0.05, 22), (28, -0.05, -4)], dtype=np.float32)
    fuv = np.array([(0, 0), (0, 1.625), (2.5, 1.625), (2.5, 0)], dtype=np.float32)
    # Modulo UVs for tiled floor
    raster_tri(fp[0], fp[1], fp[2], (0,0), (0,0.99), (0.99,0.99), floor_tex, 1.0, False)
    raster_tri(fp[0], fp[2], fp[3], (0,0), (0.99,0.99), (0.99,0), floor_tex, 1.0, False)

    for pts, uvs, tex, base_shade, emissive in quads:
        n = np.cross(pts[1] - pts[0], pts[2] - pts[0])
        nl = np.linalg.norm(n)
        if nl > 1e-6:
            n /= nl
            ndotl = max(0.0, float(np.dot(n, light_dir)))
            shade = base_shade * (0.78 + 0.30 * ndotl)
        else:
            shade = base_shade
        raster_tri(pts[0], pts[1], pts[2], uvs[0], uvs[1], uvs[2], tex, shade, emissive)
        raster_tri(pts[0], pts[2], pts[3], uvs[0], uvs[2], uvs[3], tex, shade, emissive)

    return Image.fromarray(color_buf)

# Render 4 angles of LATHE + 4 angles of TERMINAL at 2x supersampling then clean downsample!
def render_hq(model_json, yaw, pitch, w=700, h=500, target=(8.0, 11.5, 8.0), dist=42.0):
    raw = render_model_view(model_json, yaw, pitch, width=w*2, height=h*2, target=target, cam_dist=dist)
    return raw.resize((w, h), Image.BOX)

print("Rendering multi-angle previews of lathe.json...")
lathe_front = render_hq(lathe_model, yaw=4,   pitch=18, target=(8.0, 11.5, 8.5), dist=38.0)
lathe_left  = render_hq(lathe_model, yaw=-36, pitch=20, target=(7.5, 11.5, 8.0), dist=41.0)
lathe_right = render_hq(lathe_model, yaw=36,  pitch=20, target=(8.5, 11.5, 8.0), dist=41.0)
lathe_back  = render_hq(lathe_model, yaw=155, pitch=20, target=(8.0, 11.5, 8.0), dist=41.0)

print("Rendering multi-angle previews of terminal.json...")
term_front = render_hq(terminal_model, yaw=-16, pitch=8,  target=(8.0, 11.0, 3.5), dist=35.0)
term_ortho = render_hq(terminal_model, yaw=0,   pitch=6,  target=(8.0, 11.0, 3.5), dist=34.0)
term_right = render_hq(terminal_model, yaw=30,  pitch=12, target=(8.5, 11.0, 3.5), dist=36.0)
term_back  = render_hq(terminal_model, yaw=152, pitch=14, target=(8.0, 11.0, 3.5), dist=37.0)

# Compose neat labeled 2x2 showcase sheets with Russian labels + honest caption!
try:
    font_title = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 24)
    font_sub   = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 17)
    font_mono  = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 18)
    font_mono_b= ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", 18)
except Exception:
    font_title = font_sub = font_mono = font_mono_b = ImageFont.load_default()

def make_sheet(title, subtitle, views, out_path):
    # views = [(img, label), ...] of 4 images (700x500 each)
    W, H = 1460, 1150
    sheet = Image.new("RGB", (W, H), (18, 20, 19))
    draw = ImageDraw.Draw(sheet)
    draw.text((30, 20), title, fill=(138, 224, 146), font=font_title)
    draw.text((30, 54), subtitle, fill=(195, 202, 196), font=font_sub)

    positions = [(20, 95), (740, 95), (20, 620), (740, 620)]
    for (v_img, v_lbl), (px_x, px_y) in zip(views, positions):
        sheet.paste(v_img, (px_x, px_y))
        draw.rectangle([px_x, px_y, px_x + 700, px_y + 500], outline=(68, 84, 70), width=2)
        draw.rectangle([px_x + 10, px_y + 10, px_x + 480, px_y + 42], fill=(18, 22, 19))
        draw.text((px_x + 18, px_y + 15), v_lbl, fill=(224, 232, 224), font=font_sub)

    sheet.save(out_path)
    print(f"Saved preview sheet: {out_path}")

make_sheet(
    "СЛЕСАРНЫЙ СТАНОК — Рендер готовой 3D-модели формата Minecraft JSON (lathe.json)",
    "Не снимок из запущенного Minecraft, а честный 3D-рендер самой готовой модели и наших чётких пиксельных текстур",
    [
        (lathe_front, "1. Вид спереди-сверху (ракурс как на твоём фото)"),
        (lathe_left,  "2. Ракурс слева (видны 2 рычага передней бабки и педаль)"),
        (lathe_right, "3. Ракурс справа (патрон, суппорт и задняя бабка с маховиком)"),
        (lathe_back,  "4. Вид сзади (аккуратная доработка: кожух мотора и решётка)"),
    ],
    os.path.join(PREVIEW_DIR, "1_stanok_3d_model_preview.png")
)

make_sheet(
    "ЦЕХОВОЙ ТЕРМИНАЛ — Рендер готовой 3D-модели формата Minecraft JSON (terminal.json)",
    "Не снимок из запущенного Minecraft, а честный 3D-рендер самой готовой модели и наших чётких пиксельных текстур",
    [
        (term_front, "1. Ракурс слева-спереди (как на твоём втором фото)"),
        (term_ortho, "2. Прямой вид спереди (экран с «+», серая плашка, вентиляционная полка)"),
        (term_right, "3. Ракурс справа (4 серых стержня и 4 чёрных скобы-держателя)"),
        (term_back,  "4. Вид сзади (аккуратная доработка: крепёжные рельсы и шильдик)"),
    ],
    os.path.join(PREVIEW_DIR, "2_terminal_3d_model_preview.png")
)

# Also render a visual mockup of the green Minecraft Chat Menu matching Screenshot 2!
chat_img = Image.new("RGB", (1460, 760), (20, 24, 21))
# Put darkened terminal render in background just like Screenshot 2!
bg_term = term_front.resize((1460, 760), Image.BILINEAR)
bg_arr = (np.array(bg_term, dtype=np.float32) * 0.42).astype(np.uint8)
chat_img = Image.fromarray(bg_arr)
draw = ImageDraw.Draw(chat_img, "RGBA")

# Title banner at top
draw.rectangle([0, 0, 1460, 76], fill=(14, 18, 15, 235))
draw.text((28, 14), "ПРИМЕР МЕНЮ ТЕРМИНАЛА В ЧАТЕ MINECRAFT (макет для согласования)", fill=(138, 224, 146), font=font_title)
draw.text((28, 46), "Сделано в зелёном стиле твоего второго скриншота: разделитель |=---=|, кнопки в [квадратных скобках]", fill=(195, 202, 196), font=font_sub)

# Left chat box: Main menu & order list
draw.rectangle([24, 98, 715, 735], fill=(0, 0, 0, 185), outline=(46, 120, 54, 180), width=2)
left_lines = [
    ("Экран А — Открытие терминала (ПКМ по блоку):", (180, 200, 180)),
    ("", (0,0,0)),
    ("Общественный терминал~  Цех: Слесарный", (85, 255, 85)),
    ("Пользователь: Слесарь   Награда: 1 изумруд", (85, 255, 85)),
    ("|=-----------------------------------------=|", (85, 255, 85)),
    ("work: Выберите действие", (85, 255, 85)),
    ("", (0,0,0)),
    ("[Доступные заказы]", (85, 255, 85)),
    ("[Текущий заказ]", (85, 255, 85)),
    ("[Сдать готовое изделие]", (85, 255, 85)),
    ("[Перезагрузить страницу]", (85, 255, 85)),
    ("", (0,0,0)),
    ("Добро пожаловать в Инфосеть! Смена открыта.", (85, 255, 85)),
    ("Статус: Нет активного заказа", (42, 190, 62)),
    ("", (0,0,0)),
    ("─────────────────────────────────────────────", (60, 90, 60)),
    ("Экран Б — После нажатия [Доступные заказы]:", (180, 200, 180)),
    ("", (0,0,0)),
    ("Общественный терминал~  Наряды на производство", (85, 255, 85)),
    ("|=-----------------------------------------=|", (85, 255, 85)),
    ("work: Выберите заказ (оплата: 1 изумруд)", (85, 255, 85)),
    ("", (0,0,0)),
    ("[Выбрать: Батарея отопления — 1 изумруд]", (85, 255, 85)),
    ("[Выбрать: Водопроводная труба — 1 изумруд]", (85, 255, 85)),
    ("[Выбрать: Унитаз — 1 изумруд]", (85, 255, 85)),
    ("[Назад в меню терминала]", (85, 255, 85)),
]
yy = 114
for txt, col in left_lines:
    if txt:
        # Minecraft-like 1px drop shadow
        draw.text((42, yy + 2), txt, fill=(12, 38, 12, 240), font=font_mono)
        draw.text((40, yy), txt, fill=col, font=font_mono)
    yy += 23

# Right chat box: Selected order & Turn-in screen
draw.rectangle([745, 98, 1436, 735], fill=(0, 0, 0, 185), outline=(46, 120, 54, 180), width=2)
right_lines = [
    ("Экран В — Просмотр выбранного заказа:", (180, 200, 180)),
    ("", (0,0,0)),
    ("Общественный терминал~  Карточка наряда", (85, 255, 85)),
    ("|=-----------------------------------------=|", (85, 255, 85)),
    ("Изделие: Батарея отопления", (85, 255, 85)),
    ("Состояние: Свободен (можно взять в работу)", (85, 255, 85)),
    ("Награда: 1 изумруд", (85, 255, 85)),
    ("", (0,0,0)),
    ("[Взять заказ]", (85, 255, 85)),
    ("[Другие доступные заказы]", (85, 255, 85)),
    ("[На главную страницу]", (85, 255, 85)),
    ("", (0,0,0)),
    ("─────────────────────────────────────────────", (60, 90, 60)),
    ("Экран Г — Текущий заказ и сдача изделия:", (180, 200, 180)),
    ("", (0,0,0)),
    ("Общественный терминал~  Активный наряд", (85, 255, 85)),
    ("|=-----------------------------------------=|", (85, 255, 85)),
    ("Изделие: Батарея отопления", (85, 255, 85)),
    ("Состояние: Изготовлено (готово к сдаче)", (85, 255, 85)),
    ("Награда: 1 изумруд", (85, 255, 85)),
    ("", (0,0,0)),
    ("[Сдать готовое изделие]", (85, 255, 85)),
    ("[Перезагрузить страницу]", (85, 255, 85)),
    ("[На главную страницу]", (85, 255, 85)),
    ("", (0,0,0)),
    ("Подсказка: нажми мышкой на строку в [скобках].", (42, 190, 62)),
]
yy = 114
for txt, col in right_lines:
    if txt:
        draw.text((763, yy + 2), txt, fill=(12, 38, 12, 240), font=font_mono)
        draw.text((761, yy), txt, fill=col, font=font_mono)
    yy += 23

chat_out = os.path.join(PREVIEW_DIR, "3_chat_menu_mockup.png")
chat_img.save(chat_out)
print(f"Saved chat mockup: {chat_out}")


# Build combined master overview sheet so the viewer shows everything at once!
MW, MH = 1460, 1580
master = Image.new("RGB", (MW, MH), (16, 19, 17))
md = ImageDraw.Draw(master)
md.text((28, 18), "СОГЛАСОВАНИЕ МОДА: 3D-МОДЕЛИ (MINECRAFT JSON) И МЕНЮ В ЧАТЕ", fill=(138, 224, 146), font=font_title)
md.text((28, 50), "Честный 3D-рендер готовых моделей lathe.json и terminal.json с нашими текстурами (не скриншот из самой игры)", fill=(198, 206, 199), font=font_sub)

# Row 1: Lathe (3 views, 460x330 each)
md.text((28, 86), "1. Слесарный токарный станок (поворот на 4 стороны, чёткие пиксельные текстуры):", fill=(138, 224, 146), font=font_sub)
for idx, (im, lbl) in enumerate([
    (lathe_front, "Спереди (как на фото)"),
    (lathe_left,  "Слева (рычаги и педаль)"),
    (lathe_right, "Справа (патрон и бабка)")
]):
    xx, yy = 24 + idx * 474, 114
    resized = im.resize((460, 330), Image.LANCZOS)
    master.paste(resized, (xx, yy))
    md.rectangle([xx, yy, xx + 460, yy + 330], outline=(68, 88, 70), width=2)
    md.rectangle([xx + 8, yy + 8, xx + 285, yy + 36], fill=(16, 20, 17))
    md.text((xx + 14, yy + 11), lbl, fill=(225, 235, 225), font=font_sub)

# Row 2: Terminal (3 views, 460x330 each)
md.text((28, 460), "2. Общественный / цеховой терминал (экран с «+», серая плашка, решётка и 4 стержня со скобами):", fill=(138, 224, 146), font=font_sub)
for idx, (im, lbl) in enumerate([
    (term_front, "Ракурс слева (как на фото)"),
    (term_ortho, "Прямо спереди"),
    (term_right, "Ракурс справа (скобы и стержни)")
]):
    xx, yy = 24 + idx * 474, 488
    resized = im.resize((460, 330), Image.LANCZOS)
    master.paste(resized, (xx, yy))
    md.rectangle([xx, yy, xx + 460, yy + 330], outline=(68, 88, 70), width=2)
    md.rectangle([xx + 8, yy + 8, xx + 335, yy + 36], fill=(16, 20, 17))
    md.text((xx + 14, yy + 11), lbl, fill=(225, 235, 225), font=font_sub)

# Row 3: Chat menu mockup
chat_crop = chat_img.crop((0, 88, 1460, 745)).resize((1412, 635), Image.LANCZOS)
md.text((28, 834), "3. Меню терминала в чате Minecraft (зелёный стиль как на твоём скриншоте, нажимаемые [кнопки]):", fill=(138, 224, 146), font=font_sub)
master.paste(chat_crop, (24, 862))
md.rectangle([24, 862, 1436, 1497], outline=(68, 88, 70), width=2)
md.text((28, 1520), "Отдельные крупные листы со всеми 4 ракурсами (включая вид сзади) лежат в папке samosbor-locksmith-mod/previews/", fill=(165, 178, 167), font=font_sub)
master_path = os.path.join(PREVIEW_DIR, "0_obzor_modeley_i_menu.png")
master.save(master_path)
print(f"Saved master sheet: {master_path}")
