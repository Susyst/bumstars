"""The recipe for each weapon and projectile.

Swords and hammers stand on +y with their edge towards +x. Guns point along +x with their top towards +y.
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
    m.plate([(0.015, 0.22), (0.085, 0.24), (0.1, 0.92), (0.02, 1.16)], 0.026, "glow_blue", bevel=0.01, outlined=False)
    return m


def hard_shield():
    """A forearm shield whose face is made of light."""
    m = Model()
    outline = [(-0.27, -0.36), (0, -0.52), (0.27, -0.36), (0.33, 0.22), (0.2, 0.42), (-0.2, 0.42), (-0.33, 0.22)]
    inner = [(x * 0.8, y * 0.8) for x, y in outline]
    face = Model()
    face.plate(outline, 0.05, "white", bevel=0.018)
    face.plate(inner, 0.07, "glow_blue", bevel=0.01, outlined=False)
    face.plate([(-0.05, -0.3), (0.05, -0.3), (0.05, 0.28), (-0.05, 0.28)], 0.09, "white", bevel=0.012)
    face.plate(circle(0.105, 6), 0.11, "blue", bevel=0.016)
    face.plate(circle(0.05, 6), 0.13, "glow_yellow", bevel=0.008, outlined=False)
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
    m.box((0.12, 0.05, 0.285), "ink", (0.0, 1.0, 0), bevel=0.01, outlined=False)
    m.rod((-0.13, 1.0, 0), (-0.29, 1.0, 0), 0.075, "dark_steel", 0.11)
    m.rod((-0.275, 1.0, 0), (-0.3, 1.0, 0), 0.085, "glow_orange", outlined=False)
    m.box((0.09, 0.05, 0.12), "yellow", (0.02, 1.15, 0), bevel=0.014)
    return m


def wrecking_hammer():
    m = Model()
    m.rod((0, -0.5, 0), (0, 1.05, 0), 0.034, "dark_steel")
    m.box((0.5, 0.34, 0.34), "dark_steel", (0, 1.1, 0), bevel=0.04)
    for x in (-0.24, 0.24):
        m.box((0.1, 0.4, 0.4), "yellow", (x, 1.1, 0), bevel=0.03)
        m.box((0.035, 0.41, 0.1), "ink", (x, 1.1, 0), bevel=0.01, outlined=False)
    m.box((0.2, 0.06, 0.355), "glow_red", (0, 1.1, 0), bevel=0.01, outlined=False)
    return m


def shock_baton():
    m = Model()
    m.rod((0, -0.12, 0), (0, 0.16, 0), 0.026, "rubber")
    m.rod((0, 0.14, 0), (0, 0.19, 0), 0.045, "yellow")
    m.rod((0, 0.18, 0), (0, 0.72, 0), 0.03, "dark_steel")
    for y in (0.34, 0.48, 0.62):
        m.rod((0, y, 0), (0, y + 0.045, 0), 0.042, "glow_yellow", outlined=False)
    m.ball(0.045, "light_grey", (0, 0.74, 0))
    return m


def pulse_rifle():
    m = Model()
    m.box((0.055, 0.15, 0.05), "rubber", (0, -0.02, 0), (0, 0, -12), 0.012)
    m.plate([(-0.16, 0.05), (0.32, 0.05), (0.36, 0.1), (0.34, 0.17), (-0.02, 0.19), (-0.16, 0.15)], 0.085, "white", bevel=0.018)
    m.plate([(-0.42, -0.03), (-0.34, -0.05), (-0.15, 0.055), (-0.15, 0.145), (-0.42, 0.135)], 0.06, "navy", bevel=0.014)
    m.box((0.035, 0.2, 0.066), "lime", (-0.43, 0.045, 0), bevel=0.012)
    m.box((0.24, 0.06, 0.07), "navy", (0.44, 0.115, 0), bevel=0.014)
    m.rod((0.5, 0.115, 0), (0.72, 0.115, 0), 0.02, "dark_steel")
    m.rod((0.68, 0.115, 0), (0.76, 0.115, 0), 0.034, "lime")
    m.box((0.2, 0.022, 0.092), "glow_blue", (0.16, 0.115, 0), bevel=0.008, outlined=False)
    m.box((0.06, 0.15, 0.052), "lime", (0.15, -0.02, 0), (0, 0, 10), 0.012)
    m.box((0.18, 0.035, 0.03), "dark_steel", (0.08, 0.205, 0), bevel=0.01)
    m.box((0.02, 0.05, 0.05), "glow_blue", (0.17, 0.235, 0), bevel=0.006, outlined=False)
    return m


def plasma_launcher():
    m = Model()
    m.box((0.055, 0.16, 0.055), "rubber", (0, -0.02, 0), (0, 0, -12), 0.012)
    m.rod((-0.3, 0.14, 0), (0.24, 0.14, 0), 0.085, "white")
    m.rod((-0.36, 0.14, 0), (-0.27, 0.14, 0), 0.07, "orange", 0.095)
    m.rod((0.2, 0.14, 0), (0.36, 0.14, 0), 0.07, "glow_yellow", outlined=False)
    for x in (0.22, 0.28, 0.34):
        m.rod((x, 0.14, 0), (x + 0.022, 0.14, 0), 0.092, "orange")
    m.rod((0.36, 0.14, 0), (0.52, 0.14, 0), 0.085, "white", 0.125)
    m.rod((0.505, 0.14, 0), (0.53, 0.14, 0), 0.1, "ink", outlined=False)
    m.rod((0.515, 0.14, 0), (0.536, 0.14, 0), 0.065, "glow_yellow", outlined=False)
    m.rod((-0.12, 0.27, 0), (0.1, 0.27, 0), 0.05, "teal")
    m.rod((-0.06, 0.27, 0), (0.04, 0.27, 0), 0.053, "glow_yellow", outlined=False)
    m.box((0.05, 0.13, 0.05), "rubber", (0.24, 0.0, 0), bevel=0.012)
    return m


def sidearm():
    m = Model()
    m.box((0.05, 0.14, 0.045), "rubber", (0, -0.02, 0), (0, 0, -12), 0.01)
    m.plate([(-0.07, 0.04), (0.2, 0.04), (0.27, 0.075), (0.27, 0.12), (-0.07, 0.13)], 0.06, "light_grey", bevel=0.014)
    m.box((0.13, 0.022, 0.066), "glow_pink", (0.1, 0.085, 0), bevel=0.006, outlined=False)
    m.rod((0.26, 0.095, 0), (0.31, 0.095, 0), 0.02, "purple")
    return m


def _bolt(paint):
    """A laser bolt flying along -z."""
    m = Model()
    m.rod((0, 0, -0.42), (0, 0, 0.42), 0.02, paint, 0.055, outlined=False)
    m.rod((0, 0, -0.44), (0, 0, 0.2), 0.03, "glow_white", 0.02, outlined=False)
    return m


def bolt():
    return _bolt("glow_blue")


def bolt_red():
    return _bolt("glow_red")


def plasma_ball():
    m = Model()
    m.ball(0.17, "glow_yellow", outlined=False)
    m.ball(0.1, "glow_white", (0, 0, -0.1), outlined=False)
    for turn in ((90, 0, 0), (40, 30, 0), (120, 70, 0)):
        ring = Model()
        ring.lathe([(0.2, -0.018), (0.23, 0), (0.2, 0.018), (0.2, -0.018)], "glow_orange", outlined=False)
        m.merge(ring, turn=turn)
    return m


WEAPONS = {f.__name__: f for f in (energy_sword, hard_shield, rocket_hammer, wrecking_hammer, shock_baton, pulse_rifle, plasma_launcher, sidearm, bolt, bolt_red, plasma_ball)}
