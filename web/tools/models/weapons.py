"""The recipe for each weapon and projectile.

Swords and hammers stand on +y with their edge towards +x. Bows shoot along +x and stand along y.
The origin is the middle of the fist.
"""
from kit import Model, circle, rounded


def energy_sword():
    m = Model()
    m.rod((0, -0.13, 0), (0, 0.13, 0), 0.024, "rubber")
    m.rod((0, -0.17, 0), (0, -0.12, 0), 0.036, "white")
    m.plate([(-0.12, 0.13), (0.13, 0.13), (0.17, 0.2), (0.07, 0.24), (-0.06, 0.24), (-0.15, 0.19)], 0.075, "white", bevel=0.016)
    m.rod((0, 0.185, -0.045), (0, 0.185, 0.045), 0.033, "blue")
    m.plate([(-0.055, 0.22), (0.02, 0.22), (0.02, 1.1), (-0.03, 1.02), (-0.055, 0.9)], 0.045, "light_grey", bevel=0.012)
    m.plate([(0.015, 0.22), (0.085, 0.24), (0.1, 0.92), (0.02, 1.16)], 0.026, "glow_blue", bevel=0.01)
    return m


def hard_shield():
    """A forearm shield whose face is made of light."""
    m = Model()
    outline = [(-0.27, -0.36), (0, -0.52), (0.27, -0.36), (0.33, 0.22), (0.2, 0.42), (-0.2, 0.42), (-0.33, 0.22)]
    inner = [(x * 0.8, y * 0.8) for x, y in outline]
    face = Model()
    face.plate(outline, 0.05, "white", bevel=0.018)
    face.plate(inner, 0.07, "glow_blue", bevel=0.01)
    face.plate([(-0.05, -0.3), (0.05, -0.3), (0.05, 0.28), (-0.05, 0.28)], 0.09, "white", bevel=0.012)
    face.plate(circle(0.105, 6), 0.11, "blue", bevel=0.016)
    face.plate(circle(0.05, 6), 0.13, "glow_yellow", bevel=0.008)
    # Its face looks away from the back of the hand.
    m.merge(face, (-0.03, 0.02, -0.12), (0, 180, 0), 0.82)
    m.rod((0, -0.09, 0), (0, 0.09, 0), 0.022, "rubber")
    return m


def rocket_hammer():
    m = Model()
    m.rod((0, -0.42, 0), (0, 0.95, 0), 0.027, "dark_steel")
    m.rod((0, -0.2, 0), (0, 0.2, 0), 0.034, "brown")
    m.rod((0, -0.47, 0), (0, -0.41, 0), 0.045, "orange")
    m.box((0.34, 0.27, 0.27), "orange", (0.02, 1.0, 0), bevel=0.035)
    m.box((0.1, 0.32, 0.32), "light_grey", (0.22, 1.0, 0), bevel=0.028)
    m.box((0.12, 0.05, 0.285), "ink", (0.0, 1.0, 0), bevel=0.01)
    m.rod((-0.13, 1.0, 0), (-0.29, 1.0, 0), 0.075, "dark_steel", 0.11)
    m.rod((-0.275, 1.0, 0), (-0.3, 1.0, 0), 0.085, "glow_orange")
    m.box((0.09, 0.05, 0.12), "yellow", (0.02, 1.15, 0), bevel=0.014)
    return m


def wrecking_hammer():
    m = Model()
    m.rod((0, -0.5, 0), (0, 1.05, 0), 0.034, "dark_steel")
    m.box((0.5, 0.34, 0.34), "dark_steel", (0, 1.1, 0), bevel=0.04)
    for x in (-0.24, 0.24):
        m.box((0.1, 0.4, 0.4), "yellow", (x, 1.1, 0), bevel=0.03)
        m.box((0.035, 0.41, 0.1), "ink", (x, 1.1, 0), bevel=0.01)
    m.box((0.2, 0.06, 0.355), "glow_red", (0, 1.1, 0), bevel=0.01)
    return m


def shock_baton():
    m = Model()
    m.rod((0, -0.12, 0), (0, 0.16, 0), 0.026, "rubber")
    m.rod((0, 0.14, 0), (0, 0.19, 0), 0.045, "yellow")
    m.rod((0, 0.18, 0), (0, 0.72, 0), 0.03, "dark_steel")
    for y in (0.34, 0.48, 0.62):
        m.rod((0, y, 0), (0, y + 0.045, 0), 0.042, "glow_yellow")
    m.ball(0.045, "light_grey", (0, 0.74, 0))
    return m


def _limbs(m, points, paint, thick=0.045):
    """Both arms of a bow: points run from the grip to the top tip as (x, y, width), and the lower arm mirrors them."""
    for flip in (1, -1):
        front = [(x + wide / 2, y * flip) for x, y, wide in points]
        back = [(x - wide / 2, y * flip) for x, y, wide in points]
        outline = front + back[::-1]
        m.plate(outline if flip > 0 else outline[::-1], thick, paint, bevel=0.012)


def _bow(shape, limb, trim, light, grip="rubber", size=1.0):
    """Bows shoot along +x. The string is drawn by the game, between the tips in BowPose."""
    m = Model()
    m.rod((0, -0.1, 0), (0, 0.1, 0), 0.024, grip)
    _limbs(m, [(x * size, y * size, w * size) for x, y, w in shape], limb)
    for side in (1, -1):
        x, y, _ = shape[0]
        m.box((0.085 * size, 0.07, 0.07), trim, (x * size, side * (y * size + 0.02), 0), bevel=0.014)
        tx, ty, _ = shape[-1]
        m.box((0.05, 0.06, 0.055), trim, (tx * size, side * ty * size, 0), bevel=0.012)
        mx, my, mw = shape[2]
        m.box((mw * size * 0.5, 0.16 * size, 0.056), light, (mx * size, side * my * size, 0), (0, 0, side * 18), 0.01)
    return m


RECURVE = [(0.02, 0.1, 0.07), (0.06, 0.24, 0.085), (0.02, 0.42, 0.075), (-0.1, 0.58, 0.055), (-0.13, 0.66, 0.04)]


def swift_bow():
    return _bow(RECURVE, "white", "lime", "glow_blue", size=0.9)


def long_bow():
    m = _bow(RECURVE, "navy", "gold", "glow_purple", "brown", 1.2)
    for side in (1, -1):
        m.plate([(0.1, side * 0.2), (0.2, side * 0.34), (0.09, side * 0.36)][::side], 0.03, "gold", bevel=0.008)
    return m


def blast_bow():
    m = _bow([(x * 1.0, y, w * 1.55) for x, y, w in RECURVE], "orange", "dark_steel", "glow_yellow", size=1.0)
    m.rod((0.02, 0.11, 0), (0.16, 0.11, 0), 0.03, "teal")
    m.rod((0.02, -0.11, 0), (0.16, -0.11, 0), 0.03, "teal")
    return m


def robot_bow():
    return _bow(RECURVE, "dark_steel", "red", "glow_red", size=0.95)


def ion_spear():
    m = Model()
    m.rod((0, -0.75, 0), (0, 0.85, 0), 0.024, "navy")
    m.rod((0, -0.18, 0), (0, 0.18, 0), 0.031, "rubber")
    m.rod((0, -0.8, 0), (0, -0.74, 0), 0.04, "gold")
    m.rod((0, 0.8, 0), (0, 0.92, 0), 0.045, "gold", 0.03)
    m.plate([(-0.05, 0.9), (0.05, 0.9), (0.13, 1.05), (0.0, 1.42), (-0.13, 1.05)], 0.04, "white", bevel=0.014)
    m.plate([(-0.025, 0.96), (0.025, 0.96), (0.06, 1.06), (0.0, 1.3), (-0.06, 1.06)], 0.055, "glow_blue", bevel=0.01)
    for side in (1, -1):
        m.plate([(side * 0.04, 0.88), (side * 0.2, 1.0), (side * 0.17, 0.86)][::side], 0.03, "gold", bevel=0.008)
    return m


def great_axe():
    m = Model()
    m.rod((0, -0.45, 0), (0, 1.05, 0), 0.028, "brown")
    m.rod((0, -0.5, 0), (0, -0.44, 0), 0.045, "gold")
    m.rod((0, 0.72, 0), (0, 1.12, 0), 0.046, "dark_steel")
    blade = [(0.03, 0.78), (0.2, 0.72), (0.38, 0.55), (0.46, 0.9), (0.38, 1.25), (0.2, 1.08), (0.03, 1.02)]
    m.plate(blade, 0.055, "red", bevel=0.018)
    m.plate([(0.36, 0.55), (0.42, 0.5), (0.54, 0.9), (0.42, 1.3), (0.36, 1.25), (0.43, 0.9)], 0.03, "light_grey", bevel=0.01)
    m.plate([(-0.03, 0.98), (-0.24, 1.02), (-0.03, 0.82)], 0.05, "light_grey", bevel=0.012)
    m.box((0.1, 0.1, 0.075), "glow_orange", (0.17, 0.9, 0), (0, 0, 45), 0.014)
    return m


def _arrow(shaft, light, feather, length=0.8):
    """An arrow flying along -z."""
    m = Model()
    m.rod((0, 0, -length / 2), (0, 0, length / 2), 0.014, shaft)
    m.rod((0, 0, -length / 2 - 0.15), (0, 0, -length / 2), 0.004, light, 0.042)
    for turn in (0, 120, 240):
        fin = Model()
        fin.box((0.008, 0.07, 0.17), feather, (0, 0.045, length / 2 - 0.1), bevel=0.003)
        m.merge(fin, turn=(0, 0, turn))
    return m


def arrow():
    return _arrow("white", "glow_blue", "lime")


def heavy_arrow():
    return _arrow("navy", "glow_purple", "gold", 0.95)


def robot_arrow():
    return _arrow("dark_steel", "glow_red", "red")


def blast_arrow():
    m = _arrow("dark_steel", "glow_orange", "orange", 0.75)
    m.ball(0.09, "glow_yellow", (0, 0, -0.38))
    m.lathe([(0.09, -0.02), (0.115, 0), (0.09, 0.02), (0.09, -0.02)], "teal")
    return m


WEAPONS = {f.__name__: f for f in (energy_sword, hard_shield, rocket_hammer, wrecking_hammer, shock_baton, ion_spear, great_axe,
                                  swift_bow, long_bow, blast_bow, robot_bow, arrow, heavy_arrow, blast_arrow, robot_arrow)}
