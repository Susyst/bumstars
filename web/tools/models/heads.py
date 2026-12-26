"""The recipe for each face and each hairstyle. They are separate models, so that players can combine them freely."""
import numpy as np

from clay import ball, block, limb, plane, tube
from head import Head

SIDES = ((None, 1.0), (None, -1.0))
SCALE = 1.36


class HeadPiece:
    """Base class. A subclass adds painted parts to head in build()."""

    def __init__(self, sculptor):
        self.head = Head(sculptor, SCALE)
        self.build(self.head)

    def build(self, head):
        raise NotImplementedError


# --- Faces ---

class BoldFace(HeadPiece):
    """A square jaw, blue eyes and a smirk."""

    def build(self, head):
        head.face("skin_tan", jaw=1.06, chin=1.12, brow=1.05)
        head.eyes("eye_blue", "eye_blue_light", 1.12, 0.86, tilt=0.0045)
        head.brows("brow", 1.6, 0.0065, -0.001)
        head.smirk(1.35)


class BeardedFace(HeadPiece):
    """A heavy jaw and a beard in five chunks."""

    def build(self, head):
        hair = "hair_red"
        head.face("skin_tan", jaw=1.14, chin=1.25, brow=1.2, nose=1.25)
        head.eyes("eye_amber", "eye_amber_light", 1.08, 0.72, tilt=0.002)
        head.brows("brow", 2.0, 0.01, -0.004)
        head.layer(hair, 0.008, [head.plane(0, -0.046, 0.06, 0, 1, 0.42), head.plane(0, 0, -0.004, 0, 0, -1), head.ball(0, -0.066, 0.104, 0.031, 0.0155, 0.04)])
        head.hair(hair, [((0, -0.085, 0.075), (0, -0.112, 0.092), (0, -0.155, 0.086), 0.026, 0.018), *[((s * 0.028, -0.08, 0.066), (s * 0.038, -0.112, 0.074), (s * 0.04, -0.148, 0.062), 0.024, 0.017) for s in (-1, 1)], *[((s * 0.058, -0.05, 0.035), (s * 0.072, -0.088, 0.036), (s * 0.08, -0.122, 0.018), 0.026, 0.016) for s in (-1, 1)],
                         *[((0, -0.047, 0.1), (s * 0.02, -0.049, 0.101), (s * 0.047, -0.062, 0.082), 0.0085, 0.008) for s in (-1, 1)]])
        head.grin(1.05, 1.0)


class BrightFace(HeadPiece):
    """Large teal eyes and an open smile."""

    def build(self, head):
        head.face("skin_tan", jaw=0.86, chin=0.8, brow=0.6, nose=0.75)
        head.eyes("eye_teal", "eye_teal_light", 1.14, 1.32, 0.004, 1.15)
        head.brows("brow", 0.8, 0.001, 0.007)
        head.grin(0.72, 0.85)


class CoolFace(HeadPiece):
    """Narrow amber eyes with long lashes and a small smirk."""

    def build(self, head):
        head.face("skin_tan", jaw=0.88, chin=0.84, brow=0.65, nose=0.8)
        head.eyes("eye_amber", "eye_amber_light", 1.14, 1.0, 0.007, 1.35)
        head.brows("brow", 1.0, 0.006, 0.003)
        head.smirk(1.05, -1.0)


class VisorFace(HeadPiece):
    """A glowing visor around the eyes."""

    def build(self, head):
        head.face("skin_tan", jaw=0.98, chin=0.98)
        head.smirk(1.35, -1.0)
        head.plate([head.block(0, 0.0, 0.034, 0.0925, 0.029, 0.08, round=0.024, taper=0.06)], "armor_dark", detail=0.008, keep=0.16)
        head.sculptor.add([head.block(0, 0.001, 0.04, 0.0885, 0.019, 0.0795, round=0.018, taper=0.1)], "glow_blue", detail=0.007, cuts=[head.plane(0, 0, 0.045, 0, 0, -1)], keep=0.16)
        head.plate([tube("head", head.at(s * 0.08, 0.002, -0.002), head.at(s * 0.106, 0.002, -0.002), 0.032, 0.028, 0.008) for _, s in SIDES], "armor_lime", detail=0.008)


class PatchFace(HeadPiece):
    """An eye patch, a strong jaw and a toothy grin."""

    def build(self, head):
        head.face("skin_tan", jaw=1.1, chin=1.2, brow=1.15, nose=1.1)
        head.eyes("eye_teal", "eye_teal_light", 1.1, 0.8, tilt=0.004)
        head.brows("brow", 1.8, 0.008, -0.001)
        head.grin(1.05, 0.9)
        head.plate([head.ball(-0.037, -0.002, 0.077, 0.027, 0.023, 0.018, turn=(0, -18, 0))], "armor_dark", detail=0.006, keep=0.2)
        strap = head.ball(0, 0.01, -0.006, 0.0875, 0.0975, 0.1045)
        head.sculptor.add([strap], "armor_dark", cuts=[head.plane(0, 0.028, 0.06, 0.5, 1, 0.1), head.plane(0, 0.014, 0.06, -0.5, -1, -0.1)], detail=0.006)


# --- Hair ---

class SweptHair(HeadPiece):
    def build(self, head):
        hair = "hair_blond"
        head.shape()
        head.scalp(hair)
        head.hair(hair, [
            ((-0.02, 0.095, 0.062), (0.012, 0.142, 0.055), (0.062, 0.168, 0.0), 0.034, 0.022), ((-0.045, 0.09, 0.05), (-0.05, 0.14, 0.03), (-0.035, 0.175, -0.03), 0.034, 0.022),
            ((0.03, 0.095, 0.055), (0.065, 0.125, 0.04), (0.108, 0.135, -0.01), 0.03, 0.02), ((0.0, 0.11, 0.01), (0.01, 0.15, -0.03), (0.02, 0.165, -0.1), 0.046, 0.026),
            ((-0.055, 0.075, 0.0), (-0.092, 0.1, -0.03), (-0.115, 0.115, -0.085), 0.036, 0.022), ((0.06, 0.07, 0.0), (0.097, 0.085, -0.035), (0.122, 0.085, -0.095), 0.036, 0.022),
            ((0.0, 0.07, -0.08), (0.0, 0.08, -0.13), (0.01, 0.045, -0.185), 0.05, 0.026), ((-0.045, 0.03, -0.08), (-0.06, 0.02, -0.115), (-0.075, -0.03, -0.145), 0.036, 0.022), ((0.045, 0.03, -0.08), (0.06, 0.015, -0.115), (0.08, -0.04, -0.14), 0.036, 0.022),
            ((-0.02, 0.092, 0.068), (-0.045, 0.082, 0.098), (-0.068, 0.045, 0.092), 0.018, 0.011), ((0.077, 0.04, 0.03), (0.086, 0.005, 0.034), (0.08, -0.035, 0.038), 0.014, 0.009), ((-0.077, 0.04, 0.03), (-0.086, 0.005, 0.034), (-0.08, -0.035, 0.038), 0.014, 0.009)])


class ManeHair(HeadPiece):
    def build(self, head):
        hair = "hair_red"
        head.shape()
        # A mane that stands up like fire, and a beard in five chunks.
        head.scalp(hair, 0.012, 0.056)
        flames = [((0, 0.1, 0.05), (0.005, 0.165, 0.075), (0.02, 0.235, 0.07), 0.04, 0.026), ((0, 0.115, 0.0), (0, 0.19, -0.01), (-0.01, 0.265, -0.04), 0.05, 0.034), ((0, 0.1, -0.05), (0, 0.17, -0.1), (0, 0.215, -0.18), 0.052, 0.034), ((0, 0.04, -0.09), (0, 0.075, -0.16), (0, 0.075, -0.24), 0.052, 0.03), ((0, -0.02, -0.08), (0, -0.02, -0.14), (0, -0.05, -0.2), 0.05, 0.028)]
        for s in (-1, 1):
            flames += [((s * 0.035, 0.095, 0.045), (s * 0.06, 0.15, 0.06), (s * 0.075, 0.215, 0.04), 0.036, 0.024), ((s * 0.055, 0.085, 0.01), (s * 0.1, 0.135, 0.005), (s * 0.135, 0.19, -0.03), 0.042, 0.026), ((s * 0.07, 0.05, -0.02), (s * 0.12, 0.075, -0.045), (s * 0.165, 0.1, -0.095), 0.042, 0.026),
                       ((s * 0.07, 0.0, -0.035), (s * 0.11, -0.0, -0.075), (s * 0.145, -0.015, -0.135), 0.04, 0.024), ((s * 0.04, 0.08, -0.06), (s * 0.075, 0.14, -0.1), (s * 0.095, 0.17, -0.17), 0.042, 0.026)]
        head.hair(hair, flames)


class PonytailHair(HeadPiece):
    """A giant ponytail with goggles pushed up on the hair."""

    def build(self, head):
        hair = "hair_pink"
        head.shape(jaw=0.9, chin=0.9)
        head.scalp(hair, 0.012, 0.054, 0.02)
        head.hair(hair, [
            ((0.03, 0.105, 0.06), (-0.025, 0.09, 0.105), (-0.078, 0.022, 0.088), 0.03, 0.015), ((0.035, 0.105, 0.06), (0.068, 0.082, 0.085), (0.09, 0.015, 0.07), 0.026, 0.014), ((0.02, 0.105, 0.068), (0.012, 0.085, 0.107), (0.018, 0.045, 0.114), 0.017, 0.01),
            *[((s * 0.078, 0.045, 0.034), (s * 0.095, -0.02, 0.045), (s * 0.074, -0.105, 0.062), 0.022, 0.012) for s in (-1, 1)]])
        tail = [((0, 0.125, -0.085), (0.02, 0.215, -0.17), (0.05, 0.13, -0.33), 0.056, 0.04), ((0.0, 0.12, -0.095), (0.0, 0.16, -0.23), (-0.02, -0.03, -0.35), 0.064, 0.05), ((0, 0.11, -0.095), (-0.015, 0.1, -0.2), (0.03, -0.17, -0.25), 0.06, 0.046), ((0, 0.12, -0.08), (-0.06, 0.18, -0.16), (-0.1, 0.07, -0.29), 0.042, 0.03)]
        head.hair(hair, tail)
        head.plate([tube("head", head.at(0, 0.112, -0.076), head.at(0, 0.128, -0.112), 0.04, 0.043, 0.01)], "armor_teal", detail=0.008)
        # Goggles pushed up on the hair.
        strap = head.ball(0, 0.05, -0.01, 0.103, 0.1, 0.117)
        head.sculptor.add([strap], "leather_dark", cuts=[head.plane(0, 0.105, 0.08, 0, 1, 0.45), head.plane(0, 0.078, 0.08, 0, -1, -0.45)], detail=0.008)
        for _, s in SIDES:
            a, b = head.at(s * 0.038, 0.096, 0.085), head.at(s * 0.042, 0.11, 0.128)
            head.plate([tube("head", a, b, 0.05, 0.046, 0.01)], "armor_white", detail=0.008)
            head.sculptor.add([ball("head", b, [0.037, 0.037, 0.01], (-16, 0, 0))], "glow_yellow", detail=0.006)


class SpikyHair(HeadPiece):
    """Spikes with bright ends."""

    def build(self, head):
        hair, tips = "hair_black", "armor_lime"
        head.shape()
        head.scalp(hair)
        spikes = [((0.0, 0.1, 0.06), (0.035, 0.135, 0.09), (0.08, 0.15, 0.1), 0.032, 0.02), ((-0.03, 0.1, 0.055), (-0.035, 0.15, 0.075), (-0.01, 0.195, 0.085), 0.034, 0.022), ((0.04, 0.095, 0.03), (0.085, 0.13, 0.035), (0.135, 0.145, 0.02), 0.034, 0.022),
                  ((0.0, 0.115, 0.01), (0.02, 0.17, 0.005), (0.055, 0.215, -0.01), 0.04, 0.026), ((-0.055, 0.085, 0.01), (-0.09, 0.125, 0.0), (-0.125, 0.155, -0.02), 0.034, 0.022), ((0.0, 0.1, -0.05), (-0.01, 0.155, -0.085), (0.0, 0.18, -0.14), 0.044, 0.028),
                  ((0.06, 0.05, -0.04), (0.1, 0.07, -0.075), (0.13, 0.075, -0.12), 0.036, 0.022), ((-0.06, 0.05, -0.04), (-0.1, 0.065, -0.075), (-0.13, 0.065, -0.12), 0.036, 0.022), ((0.0, 0.04, -0.09), (0.0, 0.05, -0.14), (0.0, 0.03, -0.19), 0.044, 0.026)]
        head.hair(hair, spikes)
        for a, b, c, width, thick in spikes[:4]:   # the bright ends
            a, b, c = np.array(a), np.array(b), np.array(c)
            strand = head.lock(a, b, c, width * 1.05, thick * 1.08)
            place, along = head.at(*(b * 0.45 + c * 0.55)), c - b
            head.add([strand], tips, cuts=[plane(place, -along)], detail=0.0062, keep=0.16)


class BuzzHair(HeadPiece):
    def build(self, head):
        head.shape()
        head.scalp("hair_brown", 0.007, 0.05)


class BobHair(HeadPiece):
    """Chin-length, with a heavy fringe."""

    def build(self, head):
        hair = "hair_black"
        head.shape(jaw=0.9, chin=0.9)
        head.scalp(hair, 0.014, 0.05, 0.02)
        locks = [((-0.05, 0.1, 0.05), (-0.035, 0.085, 0.108), (-0.03, 0.028, 0.115), 0.03, 0.015), ((0.0, 0.105, 0.055), (0.01, 0.09, 0.112), (0.018, 0.034, 0.118), 0.03, 0.015), ((0.05, 0.095, 0.05), (0.058, 0.078, 0.095), (0.064, 0.022, 0.095), 0.03, 0.015)]
        for s in (-1, 1):
            locks += [((s * 0.08, 0.06, 0.03), (s * 0.115, -0.03, 0.035), (s * 0.075, -0.125, 0.07), 0.036, 0.022), ((s * 0.08, 0.05, -0.02), (s * 0.128, -0.035, -0.03), (s * 0.1, -0.135, 0.005), 0.042, 0.026), ((s * 0.05, 0.05, -0.07), (s * 0.09, -0.03, -0.11), (s * 0.075, -0.135, -0.08), 0.048, 0.028)]
        locks.append(((0, 0.05, -0.09), (0, -0.03, -0.14), (0, -0.13, -0.11), 0.05, 0.028))
        head.hair(hair, locks)


class LongHair(HeadPiece):
    """Loose hair down to the shoulder blades."""

    def build(self, head):
        hair = "hair_brown"
        head.shape(jaw=0.95, chin=0.95)
        head.scalp(hair, 0.013, 0.056, 0.015)
        locks = [((0.03, 0.105, 0.055), (-0.03, 0.095, 0.105), (-0.085, 0.01, 0.085), 0.03, 0.016), ((0.035, 0.105, 0.05), (0.07, 0.085, 0.085), (0.095, 0.005, 0.07), 0.028, 0.015), ((0.0, 0.115, -0.02), (0.0, 0.14, -0.07), (0.0, 0.08, -0.145), 0.055, 0.026)]
        for s in (-1, 1):
            locks += [((s * 0.082, 0.045, 0.02), (s * 0.115, -0.07, 0.03), (s * 0.1, -0.2, 0.06), 0.032, 0.02), ((s * 0.075, 0.04, -0.04), (s * 0.14, -0.1, -0.085), (s * 0.1, -0.27, -0.09), 0.046, 0.026), ((s * 0.035, 0.05, -0.085), (s * 0.07, -0.1, -0.175), (s * 0.035, -0.32, -0.15), 0.05, 0.028)]
        head.hair(hair, locks)


FACES = {"bold": BoldFace, "bright": BrightFace, "cool": CoolFace, "patch": PatchFace, "bearded": BeardedFace, "visor": VisorFace}
HAIR = {"swept": SweptHair, "ponytail": PonytailHair, "spiky": SpikyHair, "long": LongHair, "bob": BobHair, "mane": ManeHair, "buzz": BuzzHair}
