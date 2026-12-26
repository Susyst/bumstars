"""The recipe for each prop. They stand on the ground at height 0 and face +z. Sizes are in metres."""
import numpy as np

from kit import Model, circle, rounded


# --- Street furniture ---

def lamp():
    m = Model()
    m.rod((0, 0, 0), (0, 0.35, 0), 0.24, "dark_steel", 0.16)
    m.rod((0, 0.3, 0), (0, 5.2, 0), 0.075, "white", 0.06)
    m.box((0.14, 0.14, 1.5), "white", (0, 5.25, 0.55), (-6, 0, 0), 0.04)
    m.box((0.2, 0.05, 0.9), "glow_warm", (0, 5.2, 0.8), (-6, 0, 0), 0.02)
    m.box((0.2, 0.5, 0.05), "orange", (0, 2.6, 0.09), bevel=0.015)
    return m


def bench():
    m = Model()
    m.box((2.2, 0.12, 0.62), "orange", (0, 0.5, 0), bevel=0.05)
    m.box((2.2, 0.5, 0.1), "orange", (0, 0.88, -0.3), (-10, 0, 0), 0.04)
    for x in (-0.8, 0.8):
        m.box((0.12, 0.46, 0.55), "white", (x, 0.23, 0), bevel=0.04)
    return m


def _leaves(m, at, size, seed, paint="green"):
    random = np.random.default_rng(seed)
    m.ball(size, paint, at, sides=14, squash=0.86)
    for i in range(6):
        angle = i * np.pi / 3 + random.uniform(-0.3, 0.3)
        r = size * random.uniform(0.5, 0.68)
        m.ball(r, paint, np.add(at, (np.cos(angle) * size * 0.68, random.uniform(-0.25, 0.3) * size, np.sin(angle) * size * 0.68)), sides=12, squash=0.9)


def tree():
    m = Model()
    m.rod((0, -0.2, 0), (0.08, 2.5, 0), 0.24, "brown", 0.14)
    m.rod((0.05, 1.8, 0), (0.75, 2.9, 0.2), 0.1, "brown", 0.06)
    _leaves(m, (0.0, 3.7, 0), 1.35, 1)
    _leaves(m, (0.95, 3.2, 0.25), 0.7, 2, "dark_green")
    return m


def planter_tree():
    m = Model()
    m.plate(rounded(2.4, 2.4, 0.5), 0.75, "white", (0, 0.375, 0), (90, 0, 0), 0.06)
    m.plate(rounded(2.46, 2.46, 0.52), 0.14, "teal", (0, 0.16, 0), (90, 0, 0), 0.03)
    m.plate(rounded(2.05, 2.05, 0.4), 0.1, "soil", (0, 0.72, 0), (90, 0, 0), 0.02)
    m.merge(tree(), (0, 0.6, 0), scale=0.85)
    m.merge(bush(), (0.6, 0.7, 0.6), scale=0.4)
    m.merge(bush(), (-0.6, 0.7, -0.5), scale=0.34)
    return m


def bush():
    m = Model()
    _leaves(m, (0, 0.55, 0), 0.8, 5, "dark_green")
    return m


def planter():
    """A long flower box that works as low cover."""
    m = Model()
    m.box((3.4, 0.95, 1.1), "white", (0, 0.475, 0), bevel=0.08)
    m.box((3.46, 0.16, 1.16), "orange", (0, 0.2, 0), bevel=0.03)
    m.box((3.1, 0.1, 0.8), "soil", (0, 0.93, 0), bevel=0.02)
    for i, x in enumerate((-1.15, -0.4, 0.4, 1.15)):
        _leaves(m, (x, 1.2, 0), 0.42, 20 + i, "green" if i % 2 else "dark_green")
        m.ball(0.1, "pink" if i % 2 else "yellow", (x + 0.15, 1.52, 0.2), 8)
        m.ball(0.09, "yellow" if i % 2 else "pink", (x - 0.2, 1.48, 0.25), 8)
    return m


def vending_machine():
    m = Model()
    m.box((1.35, 2.3, 0.95), "red", (0, 1.15, 0), bevel=0.09)
    m.box((0.85, 1.5, 0.06), "ink", (-0.15, 1.35, 0.46), bevel=0.02)
    m.box((0.78, 1.42, 0.05), "glow_warm", (-0.15, 1.35, 0.475), bevel=0.01)
    for row in range(3):
        for i in range(4):
            x, y = -0.43 + i * 0.185, 0.78 + row * 0.46
            m.rod((x, y, 0.5), (x, y + 0.24, 0.5), 0.06, ("sky", "orange", "lime", "pink")[(i + row) % 4])
    m.box((0.2, 0.5, 0.05), "white", (0.47, 1.5, 0.47), bevel=0.02)
    m.box((0.8, 0.22, 0.05), "ink", (-0.1, 0.32, 0.47), bevel=0.02)
    m.box((1.35, 0.3, 0.1), "white", (0, 2.4, 0.4), bevel=0.04)
    return m


def food_stall():
    m = Model()
    m.box((4.0, 1.1, 2.2), "white", (0, 0.55, 0), bevel=0.1)
    m.box((4.05, 0.3, 2.25), "orange", (0, 0.55, 0), bevel=0.04)
    m.box((4.3, 0.12, 2.6), "light_grey", (0, 1.13, 0.1), bevel=0.04)
    m.box((4.0, 1.5, 0.15), "teal", (0, 1.95, -1.0), bevel=0.05)
    for x in (-1.9, 1.9):
        m.rod((x, 1.1, 1.1), (x, 2.9, 1.1), 0.05, "dark_steel")
    for i in range(8):   # striped awning
        m.box((0.56, 0.1, 2.9), "orange" if i % 2 else "white", (-1.96 + i * 0.56, 2.85, 0.25), (9, 0, 0), 0.03)
        m.plate([(-0.28, 0), (-0.2, -0.24), (0, -0.32), (0.2, -0.24), (0.28, 0)], 0.06, "orange" if i % 2 else "white", (-1.96 + i * 0.56, 2.64, 1.7), bevel=0.015)
    m.rod((-1.2, 1.18, 0.6), (-1.2, 1.5, 0.6), 0.2, "red", 0.26)
    m.rod((-0.6, 1.18, 0.7), (-0.6, 1.42, 0.7), 0.12, "yellow", 0.15)
    m.box((0.8, 0.5, 0.5), "dark_steel", (1.1, 1.42, -0.3), bevel=0.06)
    m.lathe([(0, 0), (0.42, 0.02), (0.5, 0.22), (0.3, 0.42), (0, 0.46)], "yellow", (0, 3.35, 0))   # a giant bun as its sign
    m.lathe([(0, 0), (0.54, 0), (0.54, 0.1), (0, 0.1)], "red", (0, 3.25, 0))
    m.lathe([(0, 0), (0.4, 0), (0.5, 0.18), (0, 0.18)], "yellow", (0, 3.05, 0))
    return m


def hydrant():
    m = Model()
    m.rod((0, 0, 0), (0, 0.12, 0), 0.26, "red")
    m.rod((0, 0.1, 0), (0, 0.75, 0), 0.17, "red")
    m.ball(0.19, "red", (0, 0.75, 0), 14)
    m.rod((-0.3, 0.55, 0), (0.3, 0.55, 0), 0.08, "light_grey")
    m.rod((0, 0.55, 0), (0, 0.55, 0.27), 0.1, "light_grey")
    return m


def cone():
    m = Model()
    m.box((0.56, 0.07, 0.56), "orange", (0, 0.035, 0), bevel=0.025)
    m.rod((0, 0.05, 0), (0, 0.8, 0), 0.2, "orange", 0.04)
    m.rod((0, 0.32, 0), (0, 0.5, 0), 0.152, "white", 0.114)
    return m


def barrier():
    """A street barrier, good for hiding behind."""
    m = Model()
    m.plate([(-0.42, 0), (0.42, 0), (0.42, 0.18), (0.22, 0.45), (0.18, 1.25), (-0.18, 1.25), (-0.22, 0.45), (-0.42, 0.18)], 3.0, "white", turn=(0, 90, 0), bevel=0.04)
    for i in range(5):
        m.plate([(-0.24, -0.16), (0.02, -0.16), (0.24, 0.16), (-0.02, 0.16)], 0.43, "orange", (-1.2 + i * 0.6, 0.95, 0), bevel=0.01)
    for x in (-1.3, 1.3):
        m.ball(0.11, "glow_orange", (x, 1.32, 0), 12)
    return m


def container():
    """A cargo container: high cover."""
    m = Model()
    m.box((5.2, 2.5, 2.3), "teal", (0, 1.3, 0), bevel=0.05)
    for x in np.linspace(-2.2, 2.2, 12):
        m.box((0.2, 2.1, 2.42), "teal", (x, 1.3, 0), bevel=0.05)
    for x in (-2.55, 2.55):
        for z in (-1.1, 1.1):
            m.box((0.24, 2.62, 0.24), "light_grey", (x, 1.31, z), bevel=0.03)
    m.box((1.6, 0.8, 2.48), "white", (0.4, 1.4, 0), bevel=0.02)
    return m


def screen_wall():
    """A freestanding video screen."""
    m = Model()
    m.box((4.6, 2.9, 0.4), "white", (0, 2.3, 0), bevel=0.12)
    for z in (-0.19, 0.19):
        m.box((4.1, 2.4, 0.06), "ink", (0, 2.3, z), bevel=0.02)
    for x in (-1.6, 1.6):
        m.box((0.35, 1.2, 0.35), "dark_steel", (x, 0.6, 0), bevel=0.05)
    m.box((4.2, 0.3, 0.9), "light_grey", (0, 0.15, 0), bevel=0.08)
    return m


def supply_crate():
    """Holds a power core."""
    m = Model()
    m.box((1.36, 1.36, 1.36), "blue", (0, 0.75, 0), bevel=0.08)
    for x in (-0.6, 0.6):
        for z in (-0.6, 0.6):
            m.box((0.3, 1.5, 0.3), "white", (x, 0.75, z), bevel=0.06)
    for turn in (0, 90, 180, 270):
        side = Model()
        side.box((0.62, 0.62, 0.06), "white", (0, 0.75, 0.68), bevel=0.025)
        side.plate([(0.05, 0.24), (-0.17, -0.03), (-0.02, -0.03), (-0.07, -0.24), (0.17, 0.05), (0.02, 0.05)], 0.05, "glow_yellow", (0, 0.75, 0.71), bevel=0.01)
        m.merge(side, turn=(0, turn, 0))
    m.box((0.8, 0.08, 0.8), "white", (0, 1.44, 0), bevel=0.03)
    return m


def cargo_box():
    """Light enough to be kicked around."""
    m = Model()
    m.box((0.78, 0.78, 0.78), "yellow", (0, 0.4, 0), bevel=0.05)
    m.box((0.8, 0.12, 0.8), "white", (0, 0.4, 0), bevel=0.02)
    m.box((0.12, 0.8, 0.8), "white", (0, 0.4, 0), bevel=0.02)
    return m


def _core(light, sides, rings):
    """A floating power core. Each kind has its own number of sides and rings, so colour isn't the only difference."""
    m = Model()
    m.lathe([(0, -0.46), (0.34, 0), (0, 0.46)], light, sides=sides)
    for turn in rings:
        ring = Model()
        ring.lathe([(0.48, -0.04), (0.56, 0), (0.48, 0.04), (0.43, 0), (0.48, -0.04)], "white", sides=24)
        m.merge(ring, turn=turn)
    return m


def core_power():
    return _core("glow_yellow", 6, ((90, 0, 0), (90, 0, 60), (90, 0, -60)))


def core_vital():
    m = _core("glow_green", 16, ())
    for size in ((0.95, 0.26, 0.2), (0.26, 0.95, 0.2)):
        m.box(size, "white", (0, 0, 0), bevel=0.04)
    return m


def core_swift():
    return _core("glow_blue", 3, ((0, 0, 0), (0, 0, 25)))


def core_surge():
    return _core("glow_purple", 4, ((90, 0, 0),))


def loot_box():
    m = Model()
    m.box((0.95, 0.5, 0.65), "navy", (0, 0.27, 0), bevel=0.07)
    m.box((1.0, 0.24, 0.7), "white", (0, 0.62, 0), bevel=0.09)
    for x in (-0.3, 0.3):
        m.box((0.12, 0.78, 0.74), "orange", (x, 0.38, 0), bevel=0.03)
    m.box((0.2, 0.2, 0.08), "glow_yellow", (0, 0.5, 0.36), bevel=0.03)
    return m


def workbench():
    m = Model()
    m.box((3.0, 0.2, 1.3), "orange", (0, 1.0, 0), bevel=0.05)
    for x in (-1.2, 1.2):
        m.box((0.35, 0.95, 1.1), "navy", (x, 0.47, 0), bevel=0.05)
    m.box((2.8, 1.3, 0.12), "white", (0, 1.8, -0.55), bevel=0.05)
    m.box((2.4, 0.9, 0.06), "dark_steel", (0, 1.8, -0.47), bevel=0.02)
    for x, tall in ((-0.8, 0.6), (-0.4, 0.45), (0.0, 0.6), (0.4, 0.4)):
        m.box((0.1, tall, 0.08), "steel", (x, 1.8, -0.4), bevel=0.02)
        m.box((0.24, 0.14, 0.1), "red", (x, 1.8 + tall / 2, -0.4), bevel=0.02)
    m.box((0.6, 0.35, 0.5), "steel", (0.85, 1.27, 0.1), bevel=0.06)
    m.box((0.3, 0.06, 0.3), "glow_orange", (0.85, 1.46, 0.1), bevel=0.02)
    m.lathe([(0, 1.1), (0.16, 1.1), (0.16, 1.45), (0, 1.45)], "teal", sides=14)
    return m


def skill_console():
    m = Model()
    m.lathe([(0, 0), (1.3, 0), (1.3, 0.18), (1.15, 0.3), (0, 0.3)], "white", sides=32)
    m.lathe([(1.0, 0.3), (1.12, 0.3), (1.12, 0.33), (1.0, 0.33)], "glow_purple", sides=32)
    m.lathe([(0, 0.3), (0.45, 0.3), (0.3, 0.7), (0.3, 1.0), (0.62, 1.25), (0.62, 1.35), (0, 1.35)], "navy", sides=24)
    m.lathe([(0, 1.7), (0.42, 2.2), (0, 2.7)], "glow_purple", sides=5)
    for turn in ((90, 0, 20), (90, 0, -35)):
        ring = Model()
        ring.lathe([(0.72, -0.04), (0.8, 0), (0.72, 0.04), (0.68, 0), (0.72, -0.04)], "yellow", sides=32)
        m.merge(ring, at=(0, 2.2, 0), turn=turn)
    return m


def hero_pad():
    m = Model()
    m.lathe([(0, 0), (1.45, 0), (1.45, 0.2), (1.3, 0.32), (1.1, 0.32), (1.1, 0.4), (0, 0.4)], "white", sides=36)
    m.lathe([(1.13, 0.325), (1.27, 0.325), (1.27, 0.35), (1.13, 0.35)], "glow_blue", sides=36)
    m.lathe([(0, 0.4), (0.95, 0.4), (0.95, 0.415), (0, 0.415)], "dark_steel", sides=36)
    for turn in (0, 90, 180, 270):
        side = Model()
        side.box((0.5, 0.12, 0.12), "blue", (0, 0.12, 1.42), bevel=0.03)
        m.merge(side, turn=(0, turn, 0))
    return m


# --- Vehicles ---

def _hover_car(paint, trim):
    m = Model()
    side = [(-2.1, 0.0), (1.9, 0.0), (2.2, 0.3), (2.1, 0.55), (1.2, 0.72), (0.55, 1.28), (-0.9, 1.3), (-1.55, 0.8), (-2.15, 0.7), (-2.3, 0.3)]
    m.plate(side, 1.75, paint, (0, 0.45, 0), bevel=0.14)
    m.plate([(1.0, 0.78), (0.5, 1.2), (-0.15, 1.2), (-0.15, 0.78)], 1.79, "glass_dark", (0, 0.45, 0), bevel=0.05)
    m.plate([(-0.25, 0.78), (-0.25, 1.2), (-0.85, 1.21), (-1.25, 0.82)], 1.79, "glass_dark", (0, 0.45, 0), bevel=0.05)
    m.box((0.06, 0.42, 1.4), "glass_dark", (0.93, 1.47, 0), (0, 0, 40), 0.02)
    m.box((4.1, 0.12, 1.85), trim, (-0.05, 0.62, 0), bevel=0.04)
    for z in (-0.6, 0.6):
        m.box((0.1, 0.14, 0.36), "glow_white", (2.15, 0.83, z), bevel=0.03)
        m.box((0.1, 0.12, 0.42), "glow_red", (-2.26, 0.95, z), bevel=0.03)
        for x in (-1.35, 1.35):
            m.rod((x, 0.28, z), (x, 0.5, z), 0.34, "dark_steel", 0.28)
            m.rod((x, 0.25, z), (x, 0.3, z), 0.25, "glow_blue")
    turned = Model()
    turned.merge(m, turn=(0, -90, 0))   # drives towards +z
    return turned


def hover_car_red():
    return _hover_car("red", "white")


def hover_car_yellow():
    return _hover_car("yellow", "ink")


def hover_car_blue():
    return _hover_car("sky", "white")


def wrecked_car():
    m = Model()
    m.merge(_hover_car("concrete_dark", "asphalt_dark"), (0, -0.35, 0), (6, 0, 9))
    m.box((0.9, 0.08, 1.2), "red", (1.5, 0.1, 1.2), (0, 30, 6), 0.03)
    return m


# --- Rooftops and gates ---

def antenna():
    m = Model()
    m.rod((0, 0, 0), (0, 6.0, 0), 0.09, "light_grey", 0.04)
    for y, w in ((2.0, 1.4), (3.2, 1.0), (4.4, 0.7)):
        m.box((w, 0.08, 0.08), "light_grey", (0, y, 0), bevel=0.02)
    m.ball(0.16, "glow_red", (0, 6.05, 0), 12)
    return m


def air_unit():
    m = Model()
    m.box((2.2, 1.2, 1.5), "light_grey", (0, 0.6, 0), bevel=0.08)
    for x in (-0.5, 0.5):
        m.rod((x, 1.18, 0), (x, 1.28, 0), 0.42, "dark_steel")
    m.box((1.7, 0.6, 0.06), "dark_steel", (0, 0.6, 0.74), bevel=0.02)
    return m


def water_tank():
    m = Model()
    for x in (-0.9, 0.9):
        for z in (-0.9, 0.9):
            m.rod((x, 0, z), (x * 0.9, 1.6, z * 0.9), 0.1, "dark_steel")
    m.rod((0, 1.5, 0), (0, 4.0, 0), 1.45, "orange", bevel=0.08, sides=24)
    m.rod((0, 2.4, 0), (0, 2.9, 0), 1.48, "white", sides=24)
    m.rod((0, 3.95, 0), (0, 4.8, 0), 1.5, "white", 0.15, sides=24)
    return m


def floodlight():
    m = Model()
    m.rod((0, 0, 0), (0, 11, 0), 0.22, "white", 0.14)
    m.box((3.4, 2.0, 0.35), "white", (0, 11.6, 0.2), (14, 0, 0), 0.08)
    for x in (-1.1, 0, 1.1):
        for y in (-0.45, 0.45):
            m.box((0.9, 0.7, 0.1), "glow_warm", (x, 11.6 + y, 0.4 - y * 0.25), (14, 0, 0), 0.03)
    return m


def gate():
    """The frame of a gate to another area. The game adds its colour, sign and shimmering doorway."""
    m = Model()
    for s in (-1, 1):
        m.plate([(-1.5, 0), (1.5, 0), (1.5, 1.0), (1.1, 1.8), (1.0, 6.4), (0.3, 7.2), (-1.0, 7.2), (-1.0, 1.8), (-1.5, 1.0)][::1], 2.4, "white", (s * 3.9, 0, 0), (0, 0 if s > 0 else 180, 0), 0.12)
        m.box((0.7, 3.4, 2.5), "light_grey", (s * 3.9, 4.0, 0), bevel=0.06)
        m.box((2.4, 0.5, 2.9), "dark_steel", (s * 3.9, 0.25, 0), bevel=0.08)
        m.rod((s * 3.9, 7.1, 0), (s * 3.9, 9.6, 0), 0.12, "light_grey", 0.05)
    m.box((9.6, 1.9, 2.2), "white", (0, 7.6, 0), bevel=0.2)
    m.box((7.4, 1.45, 2.35), "ink", (0, 7.6, 0), bevel=0.08)
    m.plate([(-3.2, 0), (3.2, 0), (2.2, 0.9), (-2.2, 0.9)], 1.6, "light_grey", (0, 8.5, 0), bevel=0.1)
    m.box((6.2, 0.22, 3.4), "light_grey", (0, 0.03, 0.6), bevel=0.06)
    return m


def drone():
    m = Model()
    m.ball(0.34, "white", squash=0.8)
    m.rod((0, 0, 0.2), (0, 0, 0.36), 0.16, "ink")
    m.ball(0.1, "glow_blue", (0, 0, 0.36), 10)
    for x in (-0.6, 0.6):
        m.box((0.6, 0.06, 0.1), "light_grey", (x * 0.6, 0.12, 0), bevel=0.02)
        m.rod((x, 0.08, 0), (x, 0.2, 0), 0.26, "orange")
    return m


# --- People in the stands. The game gives each their own shirt colour. ---

def _spectator(cheering):
    """Very simple, because there are over a thousand of them."""
    m = Model()
    m.box((0.5, 0.75, 0.3), "shirt", (0, 0.72, 0), bevel=0.05)
    m.box((0.44, 0.42, 0.3), "navy", (0, 0.2, 0.04), bevel=0.05)
    m.ball(0.17, "skin_tan", (0, 1.28, 0), 6, 1.1)
    m.ball(0.185, "dark_brown", (0, 1.34, -0.045), 6)
    for s in (-1, 1):
        end = (s * 0.42, 1.62, 0.05) if cheering else (s * 0.24, 0.52, 0.24)
        m.rod((s * 0.26, 0.98, 0), end, 0.065, "shirt", 0.055, sides=4)
    return m


def spectator_calm():
    return _spectator(False)


def spectator_cheering():
    return _spectator(True)


PROPS = {f.__name__: f for f in (
    lamp, bench, tree, planter_tree, bush, planter, vending_machine, food_stall, hydrant, cone, barrier, container, screen_wall,
    supply_crate, cargo_box, core_power, core_vital, core_swift, core_surge, loot_box, workbench, skill_console, hero_pad, hover_car_red, hover_car_yellow, hover_car_blue, wrecked_car,
    antenna, air_unit, water_tank, floodlight, gate, drone, spectator_calm, spectator_cheering)}
