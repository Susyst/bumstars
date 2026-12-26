"""The recipe for each fighter: which body parts, clothes and armour they are made of, and in which paint."""
import numpy as np

from anatomy import SIDES, Sculptor
from clay import ball, block, drawing, limb, pebble, plane, tube
from head import Head


def large_hands(size):
    """Bigger fists read better from far away. The bones grow with them."""
    return {finger: size for finger in ("index", "middle", "ring", "pinky", "thumb")}


class Character:
    """Base class. A subclass sets its proportions and adds painted parts in build()."""
    proportions = {}

    def __init__(self, skeleton):
        self.at = skeleton
        self.body = Sculptor(skeleton)
        self.build()

    @property
    def parts(self):
        return self.body.parts

    def add(self, lumps, paint, **options):
        self.body.add(lumps, paint, **options)

    def plate(self, lumps, paint, **options):
        """Armour or a machine part: pieces melt together only a little."""
        self.body.add(lumps, paint, **{"melt": 0.008, "detail": 0.009, **options})

    def build(self):
        raise NotImplementedError

    # --- Pieces shared by armoured fighters ---

    def shoulder_caps(self, paint, trim, size=1.0, lift=0.03, sides="lr"):
        """A smooth shell on each shoulder with a rim in a second paint."""
        for side, s in SIDES:
            if side not in sides:
                continue
            bone, c, turn = f"upperarm_{side}", self.at[f"upperarm_{side}"] + [s * 0.04, lift, 0], (0, 0, -s * 18)
            shell = lambda grow: pebble(bone, c, np.array([0.11, 0.085, 0.115]) * size + grow, turn, 2.6)
            tilt = np.array([-s * 0.31, -0.95, 0])
            self.plate([shell(0)], paint, cuts=[plane(c + tilt * 0.022 * size, tilt), shell(-0.02)])
            self.plate([shell(0.006)], trim, cuts=[plane(c + tilt * 0.03 * size, tilt), plane(c + tilt * 0.004 * size, -tilt), shell(-0.02)])

    def forearm_guards(self, paint, trim, thick=1.0):
        for side, _ in SIDES:
            bone, point = f"lowerarm_{side}", self.body.along_arm(side)
            self.plate([tube(bone, point(1.2), point(1.9), 0.064 * thick, 0.05 * thick, 0.012)], paint)
            self.body.band(bone, point(1.82), point(1.94), 0.054 * thick, trim)

    def shin_guards(self, paint, trim, thick=1.0):
        for side, _ in SIDES:
            bone, knee, ankle = f"calf_{side}", self.at[f"calf_{side}"], self.at[f"foot_{side}"]
            along = lambda t: knee + (ankle - knee) * t + [0, 0, 0.012]
            self.plate([tube(bone, along(0.9), along(0.13), 0.06 * thick, 0.078 * thick, 0.014)], paint)
            self.plate([pebble(bone, knee + [0, 0.012, 0.05 * thick], [0.056 * thick, 0.07, 0.04])], trim)

    def thigh_plates(self, paint, thick=1.0):
        for side, s in SIDES:
            hip, knee = self.at[f"thigh_{side}"], self.at[f"calf_{side}"]
            self.plate([pebble(f"thigh_{side}", hip * 0.52 + knee * 0.48 + [s * 0.022, 0, 0.036], [0.084 * thick, 0.14, 0.078 * thick], (-3, s * 14, 0))], paint)


class Rook(Character):
    """The knight: swept golden hair, white and blue armour with gold rims, and a red cape."""
    proportions = {"upperarm": 1.0, "clavicle": 1.3, "head": 0.8, "thigh": 1.07, "calf": 1.08, "spine": 1.0, **large_hands(1.22)}

    def build(self):
        at, body = self.at, self.body
        hair = "hair_blond"
        head = Head(body, 1.36)
        head.face("skin_tan", jaw=1.06, chin=1.12, brow=1.05, neck=1.15)
        head.eyes("eye_blue", "eye_blue_light", 1.12, 0.86, tilt=0.0045)
        head.brows("hair_gold_dark", 1.6, 0.0065, -0.001)
        head.smirk(1.35)
        head.scalp(hair)
        head.hair(hair, [
            ((-0.02, 0.095, 0.062), (0.012, 0.142, 0.055), (0.062, 0.168, 0.0), 0.034, 0.022), ((-0.045, 0.09, 0.05), (-0.05, 0.14, 0.03), (-0.035, 0.175, -0.03), 0.034, 0.022),
            ((0.03, 0.095, 0.055), (0.065, 0.125, 0.04), (0.108, 0.135, -0.01), 0.03, 0.02), ((0.0, 0.11, 0.01), (0.01, 0.15, -0.03), (0.02, 0.165, -0.1), 0.046, 0.026),
            ((-0.055, 0.075, 0.0), (-0.092, 0.1, -0.03), (-0.115, 0.115, -0.085), 0.036, 0.022), ((0.06, 0.07, 0.0), (0.097, 0.085, -0.035), (0.122, 0.085, -0.095), 0.036, 0.022),
            ((0.0, 0.07, -0.08), (0.0, 0.08, -0.13), (0.01, 0.045, -0.185), 0.05, 0.026), ((-0.045, 0.03, -0.08), (-0.06, 0.02, -0.115), (-0.075, -0.03, -0.145), 0.036, 0.022), ((0.045, 0.03, -0.08), (0.06, 0.015, -0.115), (0.08, -0.04, -0.14), 0.036, 0.022),
            ((-0.02, 0.092, 0.068), (-0.045, 0.082, 0.098), (-0.068, 0.045, 0.092), 0.018, 0.011), ((0.077, 0.04, 0.03), (0.086, 0.005, 0.034), (0.08, -0.035, 0.038), 0.014, 0.009), ((-0.077, 0.04, 0.03), (-0.086, 0.005, 0.034), (-0.08, -0.035, 0.038), 0.014, 0.009)])
        body.torso("cloth_navy", chest=1.1, waist=0.96)
        ribs, neck = at["spine_03"], at["neck_01"]
        collar = ball("spine_03", neck + [0, 0.075, 0.03], [0.105, 0.085, 0.115])
        # One flat wedge, so that the chest never reads as two halves.
        chest = lambda grow: [block("spine_03", ribs + [0, 0.05, 0.004], np.array([0.196, 0.135, 0.135]) + grow, round=0.06, taper=-0.24)]
        waistline = lambda drop: plane(ribs - [0, drop, 0], [0, -1, 0])
        self.plate(chest(0), "armor_white", melt=0.05, cuts=[collar, waistline(0.055)])
        self.plate(chest(0.007), "gold", melt=0.05, cuts=[collar, waistline(0.066), plane(ribs - [0, 0.043, 0], [0, 1, 0])])
        self.plate([block("spine_03", ribs + [0, 0.085, 0.135], [0.036, 0.036, 0.014], (-6, 0, 45), round=0.007)], "gold", detail=0.007)
        self.add([block("spine_03", ribs + [0, 0.085, 0.147], [0.024, 0.024, 0.012], (-6, 0, 45), round=0.006)], "glow_blue", detail=0.006)
        self.plate([block("spine_01", at["spine_02"] + [0, -0.02, 0.008], [0.118, 0.075, 0.098], round=0.05)], "armor_blue")
        body.cape("cloth_red", "cloth_red_dark", 0.2, 0.33, 0.86, back=0.15)
        self.plate([limb("spine_03", neck + [s * 0.05, 0.03, -0.09], neck + [s * 0.15, -0.0, -0.05], 0.036, 0.03) for _, s in SIDES], "cloth_red", melt=0.03)
        body.trousers("cloth_navy", thick=1.0, end=1.14)
        self.thigh_plates("armor_white", 0.98)
        self.plate([block("pelvis", at["pelvis"] + [s * 0.135, -0.035, 0.012], [0.026, 0.095, 0.085], (0, 0, s * 16), round=0.022) for _, s in SIDES], "armor_blue")
        body.belt("leather_dark", "gold", width=0.148, depth=0.13)
        body.sleeves("cloth_navy", thick=1.12, end=1.35)
        self.shoulder_caps("armor_white", "gold", 1.5, 0.045)
        self.forearm_guards("armor_white", "gold", 1.42)
        body.hands("armor_blue", thick=1.42)
        body.boots("armor_white", "armor_blue", thick=1.36, top=1.7, toe_cap="armor_blue")
        self.shin_guards("armor_white", "gold", 1.24)


class Brick(Character):
    """The scrapyard strongman: a blazing mane and beard, huge arms and rocket gauntlets."""
    proportions = {"upperarm": 1.12, "lowerarm": 1.1, "clavicle": 1.75, "spine": 1.06, "head": 0.5, "thigh": 0.96, "calf": 0.98, **large_hands(1.18)}

    def build(self):
        at, body = self.at, self.body
        skin, hair = "skin_brown", "hair_red"
        head = Head(body, 1.3)
        head.face(skin, jaw=1.2, chin=1.35, brow=1.25, nose=1.25, neck=1.75)
        head.eyes("eye_amber", "eye_amber_light", 1.08, 0.72, tilt=0.002)
        head.brows(hair, 2.0, 0.01, -0.004)
        # A mane that stands up like fire, and a beard in five chunks.
        head.scalp(hair, 0.012, 0.056)
        flames = [((0, 0.1, 0.05), (0.005, 0.165, 0.075), (0.02, 0.235, 0.07), 0.04, 0.026), ((0, 0.115, 0.0), (0, 0.19, -0.01), (-0.01, 0.265, -0.04), 0.05, 0.034), ((0, 0.1, -0.05), (0, 0.17, -0.1), (0, 0.215, -0.18), 0.052, 0.034), ((0, 0.04, -0.09), (0, 0.075, -0.16), (0, 0.075, -0.24), 0.052, 0.03), ((0, -0.02, -0.08), (0, -0.02, -0.14), (0, -0.05, -0.2), 0.05, 0.028)]
        for s in (-1, 1):
            flames += [((s * 0.035, 0.095, 0.045), (s * 0.06, 0.15, 0.06), (s * 0.075, 0.215, 0.04), 0.036, 0.024), ((s * 0.055, 0.085, 0.01), (s * 0.1, 0.135, 0.005), (s * 0.135, 0.19, -0.03), 0.042, 0.026), ((s * 0.07, 0.05, -0.02), (s * 0.12, 0.075, -0.045), (s * 0.165, 0.1, -0.095), 0.042, 0.026),
                       ((s * 0.07, 0.0, -0.035), (s * 0.11, -0.0, -0.075), (s * 0.145, -0.015, -0.135), 0.04, 0.024), ((s * 0.04, 0.08, -0.06), (s * 0.075, 0.14, -0.1), (s * 0.095, 0.17, -0.17), 0.042, 0.026)]
        head.hair(hair, flames)
        head.layer(hair, 0.008, [head.plane(0, -0.046, 0.06, 0, 1, 0.42), head.plane(0, 0, -0.004, 0, 0, -1), head.ball(0, -0.066, 0.104, 0.031, 0.0155, 0.04)])
        head.hair(hair, [((0, -0.085, 0.075), (0, -0.112, 0.092), (0, -0.155, 0.086), 0.026, 0.018), *[((s * 0.028, -0.08, 0.066), (s * 0.038, -0.112, 0.074), (s * 0.04, -0.148, 0.062), 0.024, 0.017) for s in (-1, 1)], *[((s * 0.058, -0.05, 0.035), (s * 0.072, -0.088, 0.036), (s * 0.08, -0.122, 0.018), 0.026, 0.016) for s in (-1, 1)],
                         *[((0, -0.047, 0.1), (s * 0.02, -0.049, 0.101), (s * 0.047, -0.062, 0.082), 0.0085, 0.008) for s in (-1, 1)]])
        head.grin(1.05, 1.0)
        ribs, neck = at["spine_03"], at["neck_01"]
        body.torso(skin, chest=1.62, waist=1.06, depth=0.95)
        self.add([limb("spine_03", neck + [s * 0.05, 0.06, -0.01], at[f"upperarm_{side}"] + [-s * 0.03, 0.045, -0.01], 0.075, 0.07) for side, s in SIDES], skin, melt=0.05)
        # A sleeveless top covers the chest: wide straps, with the emblem of a rocket flame.
        neckline = [ball("spine_03", neck + [0, 0.035, 0.06], [0.115, 0.13, 0.2]), *[plane([s * 0.185, 0, 0], [s, 0, 0.0]) for _, s in SIDES]]
        body.torso("cloth_black", chest=1.62, waist=1.06, depth=0.95, grow=0.012, low=0.1, cuts=neckline)
        front = ribs[2] + 0.156
        flame = [(0, -0.055), (0.05, -0.02), (0.045, 0.03), (0.024, 0.012), (0.0, 0.07), (-0.024, 0.012), (-0.045, 0.03), (-0.05, -0.02)]
        self.add([drawing("spine_03", np.array(flame) * 0.95 + ribs[:2] + [0, -0.012], front - 0.06, front + 0.012)], "armor_yellow", detail=0.007, keep=0.2)
        body.trousers("cloth_navy", thick=1.14, puff=0.012, end=1.5)
        body.belt("leather_dark", "gold", width=0.166, depth=0.15, height=0.055)
        self.plate([block("pelvis", at["pelvis"] + [0, 0.05, 0.146], [0.052, 0.038, 0.016], round=0.012)], "gold", detail=0.008)
        body.bare_arms(skin, thick=1.72)
        for side, s in SIDES:   # rocket gauntlets
            bone, point = f"lowerarm_{side}", body.along_arm(side)
            self.plate([tube(bone, point(1.28), point(1.98), 0.098, 0.122, 0.022)], "armor_orange")
            body.band(bone, point(1.24), point(1.36), 0.106, "armor_dark")
            body.band(bone, point(1.84), point(2.0), 0.13, "armor_yellow")
            self.plate([tube(bone, point(1.5) + [0, 0.1, dz], point(1.86) + [0, 0.112, dz], 0.03, 0.036, 0.008) for dz in (-0.036, 0.036)], "armor_dark")
        self.shoulder_caps("armor_orange", "armor_yellow", 1.62, 0.055, "l")
        spot = at["upperarm_l"]
        self.plate([limb("upperarm_l", spot + [0.05 + 0.055 * i, 0.15 - 0.035 * i, 0], spot + [0.075 + 0.085 * i, 0.235 - 0.045 * i, 0], 0.03, 0.004) for i in range(3)], "armor_white")
        body.hands("leather_dark", thick=1.85)
        body.boots("brown", "armor_dark", thick=1.62, top=1.4, trim="armor_orange", toe_cap="armor_orange")
        body.knee_pads("armor_orange", 1.4, 0.016)


class Nova(Character):
    """The engineer: a giant pink ponytail, goggles, a cropped flight jacket and big boots."""
    proportions = {"spine": 0.93, "clavicle": 0.84, "upperarm": 0.94, "lowerarm": 0.96, "thigh": 1.08, "calf": 1.08, **large_hands(1.12)}

    def build(self):
        at, body = self.at, self.body
        skin, hair = "skin_light", "hair_pink"
        head = Head(body, 1.42)
        head.face(skin, jaw=0.86, chin=0.8, brow=0.6, nose=0.75, neck=0.82)
        head.eyes("eye_teal", "eye_teal_light", 1.14, 1.32, 0.004, 1.15)
        head.brows("hair_pink_dark", 0.8, 0.001, 0.007)
        head.grin(0.72, 0.85)
        head.scalp(hair, 0.012, 0.054, 0.02)
        head.hair(hair, [
            ((0.03, 0.105, 0.06), (-0.025, 0.09, 0.105), (-0.078, 0.022, 0.088), 0.03, 0.015), ((0.035, 0.105, 0.06), (0.068, 0.082, 0.085), (0.09, 0.015, 0.07), 0.026, 0.014), ((0.02, 0.105, 0.068), (0.012, 0.085, 0.107), (0.018, 0.045, 0.114), 0.017, 0.01),
            *[((s * 0.078, 0.045, 0.034), (s * 0.095, -0.02, 0.045), (s * 0.074, -0.105, 0.062), 0.022, 0.012) for s in (-1, 1)]])
        tail = [((0, 0.125, -0.085), (0.02, 0.215, -0.17), (0.05, 0.13, -0.33), 0.056, 0.04), ((0.0, 0.12, -0.095), (0.0, 0.16, -0.23), (-0.02, -0.03, -0.35), 0.064, 0.05), ((0, 0.11, -0.095), (-0.015, 0.1, -0.2), (0.03, -0.17, -0.25), 0.06, 0.046), ((0, 0.12, -0.08), (-0.06, 0.18, -0.16), (-0.1, 0.07, -0.29), 0.042, 0.03)]
        head.hair(hair, tail)
        self.plate([tube("head", head.at(0, 0.112, -0.076), head.at(0, 0.128, -0.112), 0.04, 0.043, 0.01)], "armor_teal", detail=0.008)
        # Goggles pushed up on the hair.
        strap = head.ball(0, 0.05, -0.01, 0.103, 0.1, 0.117)
        self.add([strap], "leather_dark", cuts=[head.plane(0, 0.105, 0.08, 0, 1, 0.45), head.plane(0, 0.078, 0.08, 0, -1, -0.45)], detail=0.008)
        for _, s in SIDES:
            a, b = head.at(s * 0.038, 0.096, 0.085), head.at(s * 0.042, 0.11, 0.128)
            self.plate([tube("head", a, b, 0.05, 0.046, 0.01)], "armor_white", detail=0.008)
            self.add([ball("head", b, [0.037, 0.037, 0.01], (-16, 0, 0))], "glow_yellow", detail=0.006)
        body.torso("cloth_black", chest=0.84, waist=0.7, bust=0.84)
        body.trousers("cloth_black", thick=0.9)
        body.trousers("armor_teal", thick=1.04, end=0.42, puff=0.0)
        for side, s in SIDES:   # a light stripe down each leg
            hip, knee = at[f"thigh_{side}"], at[f"calf_{side}"]
            self.body.band(f"thigh_{side}", hip * 0.6 + knee * 0.4, hip * 0.54 + knee * 0.46, 0.092, "cloth_orange")
        ribs, neck = at["spine_03"], at["neck_01"]
        opening = [block("spine_03", ribs + [0, 0.0, 0.17], [0.05, 0.4, 0.14], round=0.02)]
        body.torso("cloth_white", chest=1.0, waist=1.02, bust=0.92, grow=0.022, low=0.42, cuts=opening + [ball("spine_03", neck + [0, 0.05, 0.02], [0.085, 0.08, 0.09])])
        body.torso("cloth_orange", chest=1.02, waist=1.08, bust=0.94, grow=0.028, low=0.4, high=0.5, shoulders=False, cuts=opening)
        # The stand-up collar.
        self.plate([tube("spine_03", neck + [0, -0.045, 0.0], neck + [0, 0.075, 0.012], 0.1, 0.128, 0.014)], "cloth_orange", cuts=[tube("spine_03", neck + [0, -0.06, 0.0], neck + [0, 0.12, 0.012], 0.086, 0.116, 0.004), block("spine_03", neck + [0, 0.03, 0.14], [0.055, 0.2, 0.1], round=0.02)], detail=0.01)
        body.sleeves("cloth_white", thick=1.22, end=1.7, puff=0.045, hem="cloth_orange")
        self.shoulder_caps("armor_teal", "armor_white", 0.98, 0.03)
        body.hands("leather_dark", thick=1.16)
        body.belt("leather_dark", "gold", width=0.148, depth=0.128, height=0.06)
        body.pouch("pelvis", at["pelvis"] + [0.14, -0.01, 0.03], [0.034, 0.055, 0.052], "armor_orange", (0, 0, 8))
        self.plate([block("spine_03", ribs + [0, 0.02, -0.155], [0.1, 0.12, 0.06], round=0.035)], "armor_teal")
        self.plate([tube("spine_03", ribs + [s * 0.07, -0.13, -0.19], ribs + [s * 0.07, 0.1, -0.19], 0.042, 0.042, 0.02) for _, s in SIDES], "armor_white")
        self.add([ball("spine_03", ribs + [0, 0.045, -0.214], [0.036, 0.036, 0.014])], "glow_yellow", detail=0.007)
        body.boots("armor_white", "armor_orange", thick=1.38, top=1.42, trim="armor_teal", toe_cap="armor_teal")
        body.knee_pads("armor_teal", 0.98)


class Zip(Character):
    """The street courier: spiky hair with bright tips, a glowing visor and a long scarf."""
    proportions = {"spine": 0.96, "clavicle": 1.06, "thigh": 1.1, "calf": 1.12, "upperarm": 1.0, **large_hands(1.2)}

    def build(self):
        at, body = self.at, self.body
        hair, tips = "hair_black", "armor_lime"
        head = Head(body, 1.38)
        head.face("skin_tan", jaw=0.98, chin=0.98, neck=1.0)
        head.smirk(1.35, -1.0)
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
        self.plate([head.block(0, 0.0, 0.034, 0.0925, 0.029, 0.08, round=0.024, taper=0.06)], "armor_dark", detail=0.008, keep=0.16)
        self.add([head.block(0, 0.001, 0.04, 0.0885, 0.019, 0.0795, round=0.018, taper=0.1)], "glow_blue", detail=0.007, cuts=[head.plane(0, 0, 0.045, 0, 0, -1)], keep=0.16)
        self.plate([tube("head", head.at(s * 0.08, 0.002, -0.002), head.at(s * 0.106, 0.002, -0.002), 0.032, 0.028, 0.008) for _, s in SIDES], "armor_lime", detail=0.008)
        ribs, neck = at["spine_03"], at["neck_01"]
        body.torso("cloth_navy", chest=1.08, waist=0.9, grow=0.006)
        self.plate([block("spine_03", ribs + [0, 0.045, 0.02], [0.15, 0.1, 0.105], round=0.045, taper=-0.2)], "armor_white")
        self.plate([block("spine_03", ribs + [0, -0.035, 0.03], [0.108, 0.02, 0.098], round=0.016)], "armor_lime")
        # The scarf: a thick loop and two tails that fly out behind.
        loop = [neck + [np.sin(a) * 0.118, 0.035 + np.cos(a) * -0.018, 0.018 + np.cos(a) * 0.105] for a in np.linspace(0, 2 * np.pi, 9)]
        self.add([limb("spine_03", a, b, 0.05, 0.05) for a, b in zip(loop, loop[1:])], "scarf", melt=0.02, detail=0.011)
        for x, drop, wide in ((0.05, 0.1, 0.052), (-0.055, 0.26, 0.048)):
            stops = [neck + [x, 0.045, -0.11], neck + [x * 1.6, 0.02 - drop * 0.3, -0.25], neck + [x * 2.2, -0.04 - drop, -0.43], neck + [x * 3.2, -0.02 - drop * 1.5, -0.6]]
            self.add([limb("spine_03", a, b, wide * ra, wide * rb, 0.42) for (a, b), (ra, rb) in zip(zip(stops, stops[1:]), ((0.7, 0.95), (0.95, 1.1), (1.1, 0.75)))], "scarf", melt=0.02, detail=0.011)
        self.plate([block("spine_03", ribs + [0, -0.02, -0.13], [0.11, 0.1, 0.055], round=0.03)], "armor_dark")
        self.add([block("spine_03", ribs + [0, -0.02, -0.183], [0.06, 0.012, 0.01], round=0.009)], "glow_blue", detail=0.007)
        body.sleeves("cloth_navy", thick=1.1, end=1.35)
        self.shoulder_caps("armor_white", "armor_lime", 1.08, 0.032)
        self.forearm_guards("armor_white", "armor_lime", 1.18)
        body.hands("armor_dark", thick=1.3)
        body.trousers("cloth_navy", thick=0.98, end=1.8)
        self.shin_guards("armor_white", "armor_lime", 1.02)
        for side, s in SIDES:
            hip, knee = at[f"thigh_{side}"], at[f"calf_{side}"]
            self.body.band(f"thigh_{side}", hip * 0.62 + knee * 0.38, hip * 0.56 + knee * 0.44, 0.096, "armor_dark")
        body.pouch("thigh_r", at["thigh_r"] * 0.55 + at["calf_r"] * 0.45 + [-0.1, 0, 0], [0.026, 0.07, 0.055], "armor_dark", (0, 0, -3))
        body.belt("armor_dark", "armor_lime", width=0.142, depth=0.122, height=0.045)
        body.boots("armor_white", "armor_lime", thick=1.36, top=1.45, trim="armor_dark", toe_cap="armor_dark")


class Robot(Character):
    """Base class for machines: slim rods, round joints and smooth shells."""
    shell, joint, glow = "armor_red", "gunmetal", "glow_yellow"
    limb_size = 1.0

    def limbs(self):
        t = self.limb_size
        for side, s in SIDES:
            chain = [f"upperarm_{side}", f"lowerarm_{side}", f"hand_{side}"]
            for a, b in zip(chain, chain[1:]):
                self.plate([limb(a, self.at[a], self.at[b], 0.03 * t, 0.03 * t)], self.joint)
            self.plate([ball(name, self.at[name], 0.05 * t) for name in chain], self.joint)
            chain = [f"thigh_{side}", f"calf_{side}", f"foot_{side}"]
            for a, b in zip(chain, chain[1:]):
                self.plate([limb(a, self.at[a], self.at[b], 0.036 * t, 0.034 * t)], self.joint)
            self.plate([ball(name, self.at[name], 0.056 * t) for name in chain], self.joint)
            knee, ankle = self.at[f"calf_{side}"], self.at[f"foot_{side}"]
            self.plate([block(f"calf_{side}", knee * 0.42 + ankle * 0.58, [0.062 * t, 0.12, 0.066 * t], round=0.03, taper=-0.25)], self.shell)
            elbow, wrist = self.at[f"lowerarm_{side}"], self.at[f"hand_{side}"]
            self.plate([limb(f"lowerarm_{side}", elbow * 0.7 + wrist * 0.3, elbow * 0.12 + wrist * 0.88, 0.048 * t, 0.064 * t)], self.shell)
            toe = self.at[f"ball_{side}"]
            self.plate([block(f"foot_{side}", [toe[0], 0.05, toe[2] - 0.08], [0.062 * t, 0.05, 0.13], round=0.03, taper=0.12)], self.shell)
        self.body.hands(self.joint, thick=1.1 * t)
        self.plate([limb("spine_01", self.at["pelvis"], self.at["spine_03"], 0.055 * t, 0.055 * t)], self.joint)
        self.plate([limb("neck_01", self.at["neck_01"] - [0, 0.05, 0], self.at["head"] + [0, 0.06, 0], 0.035 * t, 0.035 * t)], self.joint)


class Scrapper(Robot):
    """A battered street robot with one big eye."""
    proportions = {"spine": 0.9, "thigh": 0.9, "calf": 0.9}
    shell = "armor_red"

    def build(self):
        at = self.at
        self.limbs()
        ribs, c = at["spine_03"], self.body.skull
        self.plate([block("spine_03", ribs + [0, 0.02, 0.0], [0.19, 0.15, 0.135], round=0.06, taper=-0.12)], self.shell)
        self.plate([block("spine_03", ribs + [0, 0.0, 0.125], [0.11, 0.07, 0.022], round=0.015)], "armor_white")
        self.plate([block("spine_03", ribs + [x, 0.0, 0.147], [0.008, 0.045, 0.006], round=0.004) for x in (-0.06, -0.02, 0.02, 0.06)], "rubber", detail=0.006, melt=0.001)
        self.plate([block("pelvis", at["pelvis"] + [0, 0.0, 0], [0.135, 0.06, 0.1], round=0.035)], "gunmetal")
        self.plate([block("head", c + [0, 0.0, 0.0], [0.155, 0.115, 0.13], round=0.05)], self.shell)
        self.plate([block("head", c + [0, 0.095, 0.0], [0.16, 0.022, 0.135], round=0.018)], "armor_white")
        self.plate([limb("head", c + [0, 0, 0.11], c + [0, 0, 0.145], 0.085, 0.08)], "gunmetal", cuts=[plane(c + [0, 0, 0.142], [0, 0, 1])])
        self.plate([ball("head", c + [0, 0, 0.135], [0.06, 0.06, 0.03])], self.glow, detail=0.007)
        self.plate([limb("head", c + [0.1, 0.1, -0.03], c + [0.13, 0.25, -0.06], 0.009, 0.007), ball("head", c + [0.131, 0.26, -0.062], 0.02)], "gunmetal", detail=0.007)
        self.shoulder_caps(self.shell, "armor_white", 0.95, 0.02)


class Gunner(Robot):
    """A lookout robot: a wide visor and a tall fin."""
    proportions = {"spine": 1.0, "thigh": 1.03, "calf": 1.03}
    shell, glow = "armor_purple", "glow_pink"

    def build(self):
        at = self.at
        self.limbs()
        ribs, c = at["spine_03"], self.body.skull
        self.plate([block("spine_03", ribs + [0, 0.04, 0.0], [0.17, 0.14, 0.11], round=0.06, taper=0.25)], self.shell)
        self.plate([ball("spine_03", ribs + [0, 0.05, 0.115], [0.055, 0.055, 0.03])], self.glow, detail=0.008)
        self.plate([block("pelvis", at["pelvis"], [0.11, 0.055, 0.09], round=0.035)], "armor_white")
        self.plate([pebble("head", c, [0.115, 0.135, 0.145])], self.shell)
        self.plate([pebble("head", c + [0, 0.005, 0.012], [0.126, 0.05, 0.148])], "rubber", cuts=[plane(c + [0, 0, 0.03], [0, 0, -1])])
        self.plate([pebble("head", c + [0, 0.005, 0.016], [0.124, 0.022, 0.15])], self.glow, cuts=[plane(c + [0, 0, 0.06], [0, 0, -1])], detail=0.007)
        self.plate([block("head", c + [0, 0.14, -0.06], [0.016, 0.11, 0.09], (-25, 0, 0), round=0.012, taper=0.5)], "armor_white")
        self.shoulder_caps("armor_white", self.shell, 0.9, 0.02)


class Titan(Robot):
    """The boss: a construction mech gone wrong."""
    proportions = {"clavicle": 1.75, "upperarm": 1.05, "lowerarm": 1.05, "spine": 1.0, "thigh": 0.92, "calf": 0.95, "head": 0.55}
    shell, glow, limb_size = "armor_yellow", "glow_red", 1.9

    def build(self):
        at = self.at
        self.limbs()
        ribs = at["spine_03"]
        self.plate([block("spine_03", ribs + [0, 0.03, 0.0], [0.29, 0.19, 0.2], round=0.06, taper=0.08)], self.shell)
        self.plate([block("spine_03", ribs + [0, -0.02, 0.185], [0.17, 0.095, 0.035], round=0.02)], "gunmetal")
        self.plate([block("spine_03", ribs + [0, y, 0.222], [0.13, 0.012, 0.006], round=0.005) for y in (-0.07, -0.035, 0.0, 0.035)], self.glow, detail=0.008, melt=0.001)
        self.plate([block("spine_01", at["spine_01"] + [0, 0.02, 0], [0.16, 0.1, 0.13], round=0.05)], "gunmetal")
        self.plate([block("pelvis", at["pelvis"], [0.19, 0.085, 0.15], round=0.04)], self.shell)
        c = at["head"] + [0, 0.08, 0.09]
        self.plate([block("head", c, [0.115, 0.095, 0.115], round=0.035, taper=0.15)], "gunmetal")
        self.plate([block("head", c + [0, 0.055, 0.035], [0.13, 0.03, 0.12], (10, 0, 0), round=0.02)], self.shell)
        self.plate([block("head", c + [s * 0.05, 0.005, 0.108], [0.034, 0.014, 0.012], (0, 0, s * 14), round=0.009) for _, s in SIDES], self.glow, detail=0.006, melt=0.001)
        for side, s in SIDES:
            shoulder = at[f"upperarm_{side}"]
            self.plate([block(f"upperarm_{side}", shoulder + [s * 0.05, 0.06, 0], [0.15, 0.12, 0.165], (0, 0, -s * 10), round=0.05)], self.shell)
            self.plate([block(f"upperarm_{side}", shoulder + [s * 0.05, 0.02, 0], [0.156, 0.022, 0.171], (0, 0, -s * 10), round=0.012)], "rubber")
            self.plate([limb("spine_03", ribs + [s * 0.13, 0.1, -0.2], ribs + [s * 0.15, 0.36, -0.26], 0.045, 0.05)], "gunmetal", cuts=[plane(ribs + [s * 0.15, 0.36, -0.26], [0, 1, -0.2])])
            self.plate([ball("spine_03", ribs + [s * 0.15, 0.352, -0.258], [0.036, 0.012, 0.036])], "glow_orange", detail=0.008)
            hip, knee = at[f"thigh_{side}"], at[f"calf_{side}"]
            self.plate([block(f"thigh_{side}", (hip + knee) / 2, [0.095, 0.13, 0.1], round=0.035)], self.shell)


CHARACTERS = {"rook": Rook, "brick": Brick, "nova": Nova, "zip": Zip, "scrapper": Scrapper, "gunner": Gunner, "titan": Titan}
