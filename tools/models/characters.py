"""The recipe for each fighter: which body parts, clothes and armour they are made of, and in which paint."""
import numpy as np

from anatomy import SIDES, Sculptor
from clay import ball, block, gem, limb, plane, strut
from head import Head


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

    def hard(self, lumps, paint, **options):
        """A plate or machine part: pieces keep their edges where they meet."""
        self.body.add(lumps, paint, **{"melt": 0.003, "detail": 0.008, "sharp": 24, "keep": 0.1, **options})

    def build(self):
        raise NotImplementedError

    # --- Pieces shared by armoured fighters ---

    def shoulder_plates(self, paint, trim, size=1.0, lift=0.03):
        """Two overlapping plates on each shoulder."""
        for side, s in SIDES:
            bone, c = f"upperarm_{side}", self.at[f"upperarm_{side}"] + [s * 0.03, lift, 0]
            for i, color in enumerate((trim, paint)):
                grow, spot = size * (1.0 if i else 0.92), c + [s * (0.0 if i else 0.055) * size, (0.0 if i else -0.035) * size, 0]
                turn = (0, 0, -s * (16 if i else 34))
                self.hard([block(bone, spot, np.array([0.1, 0.06, 0.105]) * grow, turn, round=0.045 * grow, taper=0.12)], color,
                          cuts=[block(bone, spot - np.array([0, 0.034, 0]) * grow, np.array([0.078, 0.055, 0.083]) * grow, turn, round=0.035 * grow), block(bone, spot + [s * 0.02, 0.062 * grow, 0], [0.007, 0.008, 0.2], turn, round=0.001)])
            for z in (-0.06, 0.06):
                self.hard([strut(bone, c + [s * 0.045, 0.02 * size, z * size], c + [s * 0.052, 0.052 * size, z * size], 0.012, 0.01, 6)], "gunmetal", detail=0.005)

    def forearm_guards(self, paint, trim, thick=1.0):
        for side, s in SIDES:
            bone, elbow, wrist = f"lowerarm_{side}", self.at[f"lowerarm_{side}"], self.at[f"hand_{side}"]
            along = lambda t: elbow + (wrist - elbow) * t
            self.hard([strut(bone, along(0.16), along(0.9), 0.066 * thick, 0.05 * thick, 8, turn=22.5)], paint, cuts=[block(bone, along(0.5) + [0, 0.066 * thick, s * 0.02], [0.006, 0.012, 0.2], round=0.001)])
            self.hard([strut(bone, along(0.82), along(0.95), 0.056 * thick, 0.054 * thick, 8, turn=22.5), strut(bone, along(0.12), along(0.2), 0.071 * thick, 0.07 * thick, 8, turn=22.5)], trim, detail=0.007)
            self.hard([block(bone, along(0.45) + [0, 0.056 * thick, 0], [0.075, 0.016 * thick, 0.026 * thick], (0, 0, -s * 4), round=0.012)], "gunmetal", detail=0.007)

    def shin_guards(self, paint, trim, thick=1.0):
        for side, _ in SIDES:
            bone, knee, ankle = f"calf_{side}", self.at[f"calf_{side}"], self.at[f"foot_{side}"]
            along = lambda t: knee + (ankle - knee) * t + [0, 0, 0.014]
            self.hard([strut(bone, along(0.88), along(0.14), 0.058 * thick, 0.076 * thick, 8, 1.05, 22.5), block(bone, along(0.45) + [0, 0, 0.066 * thick], [0.016 * thick, 0.13, 0.016], (6, 0, 0), round=0.012)], paint)
            self.hard([block(bone, knee + [0, 0.01, 0.062 * thick], [0.05 * thick, 0.066, 0.03], (-6, 0, 0), round=0.026, taper=0.2)], trim, detail=0.007)

    def thigh_plates(self, paint, thick=1.0):
        for side, s in SIDES:
            hip, knee = self.at[f"thigh_{side}"], self.at[f"calf_{side}"]
            middle = hip * 0.52 + knee * 0.48
            self.hard([block(f"thigh_{side}", middle + [s * 0.02, 0, 0.082 * thick], [0.066 * thick, 0.13, 0.024], (-3, s * 14, 0), round=0.018, taper=0.12), block(f"thigh_{side}", middle + [s * 0.094 * thick, 0.01, 0.01], [0.02, 0.12, 0.07 * thick], (0, 0, s * 3), round=0.016)], paint,
                      cuts=[block(f"thigh_{side}", middle + [0, 0.03, 0.115 * thick], [0.2, 0.005, 0.014], (0, 0, s * 12), round=0.001)])


class Rook(Character):
    """The tank: a hard-faced veteran in worn white and blue power armour."""
    proportions = {"upperarm": 1.0, "clavicle": 1.25, "thigh": 1.0, "calf": 1.02, "spine": 1.03}

    def build(self):
        at, body = self.at, self.body
        head = Head(body, 1.12, jaw=1.14)
        head.face("skin_tan", brow_drop=0.004, brow=1.15, nose=1.1)
        head.eyes("eye_blue", "skin_tan", tilt=4)
        head.brows("hair_brown", drop=0.004, weight=1.2)
        head.mouth("lips", corner=-0.002)
        self.add([head.block(0, -0.108, 0.07, 0.031, 0.017, 0.022, round=0.012)], "hair_brown", detail=0.006)   # goatee
        shell = lambda grow, *shift: gem("head", head.at(0, 0.03 + (shift[0] if shift else 0), -0.012), np.array([0.108, 0.122, 0.128]) * head.scale * grow)
        window = [head.block(0, -0.04, 0.115, 0.05, 0.085, 0.075, round=0.022), head.plane(0, -0.1, 0, 0, -1, 0.35)]
        self.hard([shell(1.0), head.block(0, 0.06, 0.095, 0.075, 0.018, 0.035, turn=(14, 0, 0), round=0.012)], "armor_white", cuts=[shell(0.88), *window], detail=0.006, melt=0.006)
        self.hard([head.block(0, 0.12, -0.02, 0.013, 0.036, 0.1, turn=(8, 0, 0), round=0.01, taper=0.3)], "armor_blue", detail=0.006)
        self.hard([lump for _, s in SIDES for lump in (strut("head", head.at(s * 0.095, 0.0, -0.01), head.at(s * 0.12, 0.0, -0.01), 0.04, 0.034, 8), head.block(s * 0.078, -0.07, 0.055, 0.012, 0.045, 0.034, turn=(-18, 0, s * 8), round=0.008))], "armor_blue", detail=0.006)
        self.hard([strut("head", head.at(0.118, 0.01, -0.03), head.at(0.122, 0.17, -0.055), 0.006, 0.004, 6)], "gunmetal", detail=0.004)
        body.torso("cloth_navy", chest=1.12, waist=1.1, wrinkles=0.01)
        ribs = at["spine_03"]
        collar = ball("spine_03", at["neck_01"] + [0, 0.05, 0.03], [0.1, 0.075, 0.105])
        # Breastplate: two chest plates, a stomach plate and a reactor.
        self.hard([block("spine_03", ribs + [0, 0.045, -0.01], [0.215, 0.13, 0.125], round=0.06, taper=-0.12)], "armor_white", cuts=[collar, block("spine_03", ribs + [0, 0.03, 0.16], [0.007, 0.2, 0.06], round=0.001)])
        self.hard([block("spine_03", ribs + [s * 0.098, 0.06, 0.112], [0.083, 0.066, 0.036], (-10, s * 16, s * 5), round=0.024) for _, s in SIDES], "armor_white", cuts=[collar])
        self.hard([block("spine_03", ribs + [s * 0.125, 0.085, 0.142], [0.04, 0.014, 0.016], (-10, s * 16, s * 5), round=0.005) for _, s in SIDES], "armor_blue", detail=0.005)
        self.hard([strut("spine_03", ribs + [0, 0.0, 0.1], ribs + [0, 0.0, 0.152], 0.043, 0.036, 8)], "gunmetal", detail=0.006)
        self.add([ball("spine_03", ribs + [0, 0.0, 0.15], [0.025, 0.025, 0.012])], "glow_blue", detail=0.005)
        self.hard([block(bone, spot + [0, y, 0.012], [0.135 - i * 0.012, 0.036, 0.105], round=0.03) for i, (bone, spot, y) in enumerate((("spine_02", at["spine_02"], 0.03), ("spine_01", at["spine_02"], -0.045)))], "gunmetal")
        self.hard([block("spine_03", ribs + [0, 0.06, -0.16], [0.13, 0.13, 0.055], round=0.03, taper=0.15)], "armor_blue", cuts=[block("spine_03", ribs + [0, y, -0.215], [0.07, 0.008, 0.02], round=0.002) for y in (0.03, 0.06, 0.09)])
        self.hard([strut("spine_03", ribs + [s * 0.09, -0.06, -0.2], ribs + [s * 0.09, 0.15, -0.2], 0.038, 0.034, 8) for _, s in SIDES], "gunmetal")
        self.add([ball("spine_03", ribs + [s * 0.09, -0.06, -0.2], [0.026, 0.01, 0.026]) for _, s in SIDES], "glow_blue", detail=0.006)
        body.trousers("cloth_navy", thick=1.1)
        self.thigh_plates("armor_white", 1.06)
        self.hard([block("pelvis", at["pelvis"] + [s * 0.15, 0.0, 0.01], [0.03, 0.085, 0.075], (0, 0, s * 14), round=0.018) for _, s in SIDES] + [block("pelvis", at["pelvis"] + [0, -0.01, 0.125], [0.05, 0.075, 0.018], (-8, 0, 0), round=0.012, taper=-0.25)], "armor_blue")
        body.belt("leather_dark", "brass", width=0.16, depth=0.13)
        body.sleeves("cloth_navy", thick=1.15)
        self.shoulder_plates("armor_white", "armor_blue", 1.28)
        self.forearm_guards("armor_white", "armor_blue", 1.2)
        body.hands("rubber", thick=1.2, knuckle_plate="armor_white")
        body.boots("armor_dark", "rubber", thick=1.12, top=1.72, toe_cap="armor_white")
        self.shin_guards("armor_white", "armor_blue", 1.24)


class Brick(Character):
    """The bruiser: huge arms, a red mohawk and work clothes."""
    proportions = {"upperarm": 1.06, "lowerarm": 1.04, "clavicle": 1.3, "spine": 1.06, "thigh": 0.96, "calf": 0.96}

    def build(self):
        at, body = self.at, self.body
        skin, hair = "skin_brown", "hair_red"
        head = Head(body, 1.14, jaw=1.26)
        head.face(skin, brow_drop=0.007, brow=1.35, nose=1.3, gaunt=0.9)
        head.eyes("eye_amber", skin, tilt=9)
        head.brows(hair, drop=0.007, weight=1.5)
        # Mohawk of hard spikes over shaved sides.
        spikes = [((0, 0.1, 0.075), (0, 0.175, 0.105)), ((0, 0.12, 0.04), (0, 0.215, 0.05)), ((0, 0.125, 0.0), (0, 0.23, -0.01)), ((0, 0.118, -0.04), (0, 0.215, -0.075)), ((0, 0.095, -0.075), (0, 0.175, -0.135)), ((0, 0.055, -0.1), (0, 0.11, -0.175)), ((0, 0.01, -0.105), (0, 0.035, -0.17))]
        self.hard([strut("head", head.at(*a), head.at(*b), 0.034, 0.007, 6, 1.5) for a, b in spikes], hair, melt=0.008, detail=0.007, sharp=35)
        # A square beard with a gap for the mouth.
        self.hard([head.block(0, -0.112, 0.058, 0.05, 0.034, 0.044, turn=(-6, 0, 0), round=0.02, taper=-0.2)] + [head.limb((s * 0.082, 0.01, 0.012), (s * 0.07, -0.085, 0.04), 0.01, 0.024) for _, s in SIDES]
                  + [head.limb((0, -0.053, 0.108), (s * 0.034, -0.07, 0.09), 0.009, 0.011) for _, s in SIDES], hair, melt=0.012, detail=0.006, sharp=35, cuts=[head.ball(0, -0.068, 0.12, 0.022, 0.0065, 0.026)])
        head.mouth("lips", 0.85)
        self.add([head.limb((0.03, 0.052, 0.088), (0.05, -0.02, 0.084), 0.0028, 0.0022)], "lips", detail=0.003)   # an old scar over one eye
        body.torso(skin, chest=1.3, waist=1.18, depth=1.12, muscles=1.0)
        # A harness of leather straps with a steel ring.
        ribs = at["spine_03"]
        between, beside = block("pelvis", ribs, [0.092, 1, 1], round=0.0), [plane([s * 0.138, 0, 0], [s, 0, 0]) for _, s in SIDES]
        body.torso("brown", chest=1.3, waist=1.18, depth=1.12, muscles=1.0, grow=0.011, low=0.12, cuts=[between, *beside])
        for _, s in SIDES:
            self.hard([block("spine_03", ribs + [s * 0.115, 0.0, 0.128], [0.03, 0.022, 0.012], round=0.005)], "gunmetal", detail=0.005)
        body.trousers("cloth_navy", thick=1.24, puff=0.035, end=1.62, wrinkles=0.016)
        body.knee_pads("armor_orange", "leather_dark", 1.3)
        body.belt("leather_dark", "brass", width=0.172, depth=0.142, height=0.05)
        for s in (-1, 1):
            body.pouch("pelvis", at["pelvis"] + [s * 0.17, 0.015, 0.02], [0.028, 0.05, 0.048], "brown", "leather_dark")
        body.bare_arms(skin, thick=1.55)
        self.forearm_guards("armor_orange", "gunmetal", 1.5)
        for side, s in SIDES:
            mid = (at[f"lowerarm_{side}"] + at[f"hand_{side}"]) / 2
            self.hard([block(f"lowerarm_{side}", mid + [0, 0.112, 0], [0.05, 0.012, 0.022], round=0.008)], "gunmetal", detail=0.006)
            self.add([block(f"lowerarm_{side}", mid + [0, 0.124, 0], [0.034, 0.006, 0.01], round=0.003)], "glow_orange", detail=0.004)
        # One armoured shoulder with a cut-off spike.
        c = at["upperarm_l"] + [0.045, 0.055, 0]
        self.hard([block("upperarm_l", c, [0.115, 0.06, 0.125], (0, 0, -20), round=0.05, taper=0.15)], "armor_orange", cuts=[block("upperarm_l", c - [0, 0.028, 0], [0.105, 0.058, 0.115], (0, 0, -20), round=0.045)])
        self.hard([strut("upperarm_l", c + [0.01 + x, 0.045 - x * 0.4, z], c + [0.03 + x, 0.105 - x * 0.4, z], 0.022, 0.008, 6) for x, z in ((-0.03, 0), (0.04, 0.05), (0.04, -0.05))], "gunmetal", detail=0.006)
        body.hands("leather_dark", thick=1.45, knuckle_plate="gunmetal")
        body.boots("dark_brown", "rubber", thick=1.32, top=1.5, trim="brown", toe_cap="gunmetal")


class Nova(Character):
    """The demolition engineer: goggles, a blast jacket and a high ponytail."""
    proportions = {"spine": 0.95, "clavicle": 0.88, "upperarm": 0.94, "lowerarm": 0.96, "thigh": 1.03, "calf": 1.02}

    def build(self):
        at, body = self.at, self.body
        skin, hair = "skin_light", "hair_pink"
        head = Head(body, 1.08, jaw=0.86)
        head.face(skin, brow=0.72, nose=0.82, gaunt=0.6)
        head.eyes("eye_teal", skin, tilt=9)
        head.brows(hair, drop=0.002, weight=0.75)
        head.mouth("lips", 0.85, corner=0.003)
        face = [head.block(0, -0.045, 0.1, 0.066, 0.092, 0.062, round=0.02)]
        self.add([head.ball(0, 0.043, -0.017, 0.093, 0.1, 0.109), head.ball(0, -0.01, -0.05, 0.08, 0.07, 0.066)], hair, melt=0.02, cuts=face + [head.plane(0, -0.06, 0, 0, -1, -0.2)], detail=0.007)
        # Hair in hard-edged locks: a swept fringe, long sides and the ponytail.
        locks = [((0.03, 0.13, 0.045), (-0.055, 0.052, 0.1), 0.024), ((0.045, 0.125, 0.05), (-0.01, 0.06, 0.112), 0.022), ((-0.02, 0.13, 0.04), (-0.085, 0.03, 0.075), 0.024), ((0.05, 0.12, 0.04), (0.088, 0.02, 0.07), 0.024),
                 ((0.088, 0.04, 0.045), (0.084, -0.095, 0.062), 0.017), ((-0.088, 0.04, 0.045), (-0.084, -0.08, 0.062), 0.017)]
        self.hard([strut("head", head.at(*a), head.at(*b), r * head.scale, 0.005, 5, 0.8) for a, b, r in locks], hair, melt=0.007, detail=0.006, sharp=35)
        tail = [((0, 0.1, -0.09), (0.0, 0.13, -0.165), 0.024, 0.04), ((0, 0.13, -0.16), (0.012, 0.03, -0.235), 0.043, 0.038), ((0.01, 0.04, -0.23), (0.0, -0.13, -0.225), 0.038, 0.006), ((0.012, 0.09, -0.2), (0.05, -0.07, -0.25), 0.03, 0.005), ((0.0, 0.09, -0.2), (-0.045, -0.09, -0.24), 0.03, 0.005)]
        self.hard([strut("head", head.at(*a), head.at(*b), ra, rb, 6) for a, b, ra, rb in tail], hair, melt=0.012, detail=0.008, sharp=35)
        self.hard([strut("head", head.at(0, 0.098, -0.098), head.at(0, 0.112, -0.125), 0.034, 0.034, 8)], "armor_orange", detail=0.006)
        # Welding goggles pushed up on the forehead.
        self.add([head.ball(0, 0.066, -0.012, 0.1, 0.09, 0.116)], "leather_dark", cuts=[head.plane(0, 0.092, 0.08, 0, 1, 0.45), head.plane(0, 0.066, 0.08, 0, -1, -0.45)], detail=0.006)
        for _, s in SIDES:
            a, b = head.at(s * 0.037, 0.075, 0.085), head.at(s * 0.041, 0.09, 0.127)
            self.hard([strut("head", a, b, 0.034, 0.031, 8)], "gunmetal", detail=0.005)
            self.add([strut("head", b - (b - a) * 0.1, b + (b - a) * 0.06, 0.023, 0.022, 8)], "glow_yellow", detail=0.004)
        body.torso("cloth_black", chest=0.82, waist=0.78, bust=0.88)
        body.trousers("cloth_grey", thick=0.92, wrinkles=0.012)
        body.knee_pads("armor_teal", "cloth_black", 0.98)
        ribs, neck = at["spine_03"], at["neck_01"]
        opening = [block("spine_03", ribs + [0, 0.0, 0.16], [0.045, 0.34, 0.12], round=0.02)]
        body.torso("cloth_white", chest=0.98, waist=1.0, bust=0.92, grow=0.02, low=0.33, wrinkles=0.012, cuts=opening + [ball("spine_03", neck + [0, 0.05, 0.02], [0.078, 0.07, 0.085])])
        body.torso("cloth_orange", chest=1.0, waist=1.05, grow=0.024, low=0.3, high=0.39, shoulders=False, cuts=opening)
        self.hard([strut("spine_03", neck + [s * 0.06, 0.045, -0.06], neck + [s * 0.1, 0.03, 0.04], 0.028, 0.03, 6) for _, s in SIDES] + [strut("spine_03", neck + [s * 0.098, 0.04, 0.03], neck + [s * 0.058, -0.06, 0.1], 0.032, 0.02, 6) for _, s in SIDES] + [strut("spine_03", neck + [-0.065, 0.045, -0.06], neck + [0.065, 0.045, -0.06], 0.028, 0.028, 6)], "cloth_orange", melt=0.01)
        # Armour on the chest: a bandolier of shells.
        for i in range(5):
            t = i / 4
            spot = ribs + np.array([-0.092 + 0.02 * t, 0.085 - 0.17 * t, 0.115 - 0.01 * abs(t - 0.4)])
            self.hard([strut("spine_03", spot - [0, 0.0, 0.0] + [-0.017, 0, 0], spot + [0.02, 0.004, 0.004], 0.0125, 0.0125, 8)], "brass" if i % 2 == 0 else "armor_orange", detail=0.0045)
        body.sleeves("cloth_white", thick=1.12, end=1.72, puff=0.03, hem="cloth_orange")
        for side, s in SIDES:
            shoulder = at[f"upperarm_{side}"] + [s * 0.04, 0.05, 0]
            self.hard([block(f"upperarm_{side}", shoulder, [0.078, 0.046, 0.086], (0, 0, -s * 18), round=0.028, taper=0.1)], "armor_teal", cuts=[block(f"upperarm_{side}", shoulder - [0, 0.026, 0], [0.066, 0.042, 0.074], (0, 0, -s * 18), round=0.02)], detail=0.007)
        body.hands("leather_dark", thick=0.98, knuckle_plate="armor_teal")
        body.belt("leather_dark", "brass", width=0.135, depth=0.112, height=0.035)
        body.pouch("pelvis", at["pelvis"] + [0.135, 0.0, 0.03], [0.026, 0.045, 0.045], "brown", "leather_dark", (0, 0, 6))
        self.hard([block("thigh_r", at["thigh_r"] + [-0.098, -0.17, 0.0], [0.022, 0.075, 0.05], (0, 0, -3), round=0.012)], "armor_teal", cuts=[block("thigh_r", at["thigh_r"] + [-0.12, -0.17, 0], [0.008, 0.05, 0.028], round=0.003)])
        self.hard([block("spine_03", ribs + [0, 0.02, -0.15], [0.09, 0.11, 0.05], round=0.026, taper=0.1)], "armor_teal", cuts=[block("spine_03", ribs + [0, -0.03, -0.2], [0.05, 0.007, 0.02], round=0.001), block("spine_03", ribs + [0, -0.055, -0.2], [0.05, 0.007, 0.02], round=0.001)])
        self.hard([strut("spine_03", ribs + [0, 0.055, -0.19], ribs + [0, 0.055, -0.212], 0.045, 0.04, 8)], "gunmetal", detail=0.006)
        self.add([ball("spine_03", ribs + [0, 0.055, -0.212], [0.027, 0.027, 0.01])], "glow_yellow", detail=0.005)
        body.boots("leather_dark", "rubber", thick=1.04, top=1.45, trim="cloth_orange", toe_cap="armor_teal")


class Zip(Character):
    """The gunner: a masked street courier with a hood and a glowing visor."""
    proportions = {"spine": 0.98, "clavicle": 0.98, "thigh": 1.05, "calf": 1.06, "upperarm": 0.98}

    def build(self):
        at, body = self.at, self.body
        head = Head(body, 1.08, jaw=0.98)
        head.face("skin_tan")
        # A hard half-mask with filters, and an angular visor.
        self.hard([head.block(0, -0.078, 0.058, 0.07, 0.05, 0.062, turn=(4, 0, 0), round=0.03, taper=-0.2), head.block(0, -0.062, 0.115, 0.024, 0.03, 0.016, turn=(-10, 0, 0), round=0.01)], "armor_dark", melt=0.008, detail=0.006, cuts=[head.block(0, y, 0.13, 0.014, 0.0035, 0.012, round=0.001) for y in (-0.05, -0.062, -0.074)])
        self.hard([strut("head", head.at(s * 0.042, -0.085, 0.098), head.at(s * 0.06, -0.092, 0.125), 0.021, 0.018, 8) for _, s in SIDES], "gunmetal", detail=0.005)
        self.hard([head.block(0, 0.006, 0.05, 0.09, 0.033, 0.062, turn=(-4, 0, 0), round=0.022)], "armor_dark", detail=0.006)
        self.add([head.block(0, 0.006, 0.0565, 0.0855, 0.0175, 0.062, turn=(-4, 0, 0), round=0.017)], "glow_blue", detail=0.005, sharp=28, cuts=[head.plane(0, 0, 0.045, 0, 0, -1), head.block(0, -0.012, 0.13, 0.012, 0.012, 0.03, round=0.006)])
        opening = [head.block(0, -0.02, 0.12, 0.074, 0.092, 0.085, round=0.03)]
        hood = lambda grow: [gem("head", head.at(0, 0.032, -0.012), np.array([0.118, 0.13, 0.135]) * head.scale + grow), head.block(0, -0.085, -0.015, 0.105, 0.05, 0.1, round=0.04), strut("head", head.at(0, 0.07, -0.08), head.at(0, 0.055, -0.19), 0.085, 0.02, 6)]
        self.add(hood(0), "cloth_navy", melt=0.03, cuts=opening, detail=0.007, sharp=40, wrinkles=0.01)
        self.add(hood(0.007), "armor_lime", melt=0.03, cuts=opening + [head.plane(0, 0.02, 0.066, 0, -0.12, -1)], detail=0.007)
        body.torso("cloth_grey", chest=0.98, waist=0.95)
        ribs, neck = at["spine_03"], at["neck_01"]
        body.torso("cloth_navy", chest=1.02, waist=1.04, grow=0.014, low=0.14, wrinkles=0.014)
        self.add([block("spine_03", neck + [0, 0.02, 0.012], [0.105, 0.05, 0.1], round=0.045)], "cloth_navy", wrinkles=0.014)
        # Chest rig: a plate, magazines and a radio.
        self.hard([block("spine_03", ribs + [0, 0.03, 0.082], [0.115, 0.105, 0.032], (-4, 0, 0), round=0.022, taper=0.12)], "armor_dark", cuts=[block("spine_03", ribs + [0, 0.075, 0.12], [0.08, 0.004, 0.01], round=0.001)])
        for x in (-0.066, 0.0, 0.066):
            body.pouch("spine_03", ribs + [x, -0.045, 0.125], [0.027, 0.046, 0.017], "cloth_olive", "cloth_grey", (-4, 0, 0))
        self.hard([block("spine_03", ribs + [0.07, 0.085, 0.118], [0.023, 0.032, 0.014], round=0.006), strut("spine_03", ribs + [0.085, 0.11, 0.115], ribs + [0.09, 0.19, 0.11], 0.005, 0.004, 6)], "gunmetal", detail=0.005)
        self.add([block("spine_03", ribs + [-0.06, 0.095, 0.115], [0.032, 0.007, 0.006], (0, 0, 0), round=0.003)], "glow_blue", detail=0.004)
        for _, s in SIDES:
            strap = [ribs + [s * 0.085, 0.1, 0.098], neck + [s * 0.095, 0.022, 0.03], neck + [s * 0.095, 0.022, -0.04], ribs + [s * 0.08, 0.08, -0.115]]
            self.add([limb("spine_03", p, q, 0.019, 0.019) for p, q in zip(strap, strap[1:])], "armor_dark", detail=0.007, melt=0.008)
        self.hard([block("spine_03", ribs + [0, 0.02, -0.145], [0.1, 0.12, 0.05], round=0.024)], "armor_dark", cuts=[block("spine_03", ribs + [0, 0.07, -0.2], [0.07, 0.006, 0.02], round=0.001)])
        self.add([block("spine_03", ribs + [0, 0.0, -0.194], [0.055, 0.012, 0.006], (0, 0, 20), round=0.004)], "glow_blue", detail=0.005)
        body.sleeves("cloth_navy", thick=1.12, end=1.0, puff=0.012, hem="armor_lime")
        body.sleeves("cloth_grey", thick=0.96, start=0.7, end=2.0)
        for side, s in SIDES:
            c = at[f"upperarm_{side}"] + [s * 0.05, 0.052, 0]
            self.hard([block(f"upperarm_{side}", c, [0.082, 0.044, 0.086], (0, 0, -s * 18), round=0.026, taper=0.1)], "armor_dark", detail=0.007, cuts=[block(f"upperarm_{side}", c - [0, 0.026, 0], [0.07, 0.04, 0.074], (0, 0, -s * 18), round=0.02)])
            self.hard([block(f"upperarm_{side}", c + [s * 0.012, 0.042, 0], [0.036, 0.006, 0.012], (0, 0, -s * 18), round=0.003)], "armor_lime", detail=0.004)
        self.forearm_guards("armor_dark", "armor_lime", 0.94)
        body.hands("leather_dark", thick=1.0, knuckle_plate="gunmetal")
        body.trousers("cloth_black", thick=1.08, puff=0.024, end=1.74, wrinkles=0.017)
        body.knee_pads("armor_dark", "cloth_grey", 1.08)
        for side, s in SIDES:
            hip, knee = at[f"thigh_{side}"], at[f"calf_{side}"]
            body.pouch(f"thigh_{side}", hip * 0.55 + knee * 0.45 + [s * 0.1, 0, 0], [0.02, 0.062, 0.05], "cloth_olive", "cloth_grey", (0, 0, s * 3))
        body.belt("leather_dark", "armor_lime", width=0.146, depth=0.118, height=0.04)
        body.boots("cloth_grey", "armor_lime", thick=1.06, top=1.7, toe_cap="armor_dark")


class Robot(Character):
    """Base class for machines: bare rods, bolted joints and worn shells."""
    shell, joint, glow = "armor_red", "gunmetal", "glow_yellow"
    limb_size = 1.0

    def limbs(self):
        t = self.limb_size
        for side, s in SIDES:
            chain = [f"upperarm_{side}", f"lowerarm_{side}", f"hand_{side}"]
            for a, b in zip(chain, chain[1:]):
                self.hard([limb(a, self.at[a], self.at[b], 0.03 * t, 0.03 * t)], self.joint)
            self.hard([ball(name, self.at[name], 0.05 * t) for name in chain], self.joint)
            chain = [f"thigh_{side}", f"calf_{side}", f"foot_{side}"]
            for a, b in zip(chain, chain[1:]):
                self.hard([limb(a, self.at[a], self.at[b], 0.036 * t, 0.034 * t)], self.joint)
            self.hard([ball(name, self.at[name], 0.056 * t) for name in chain], self.joint)
            knee, ankle = self.at[f"calf_{side}"], self.at[f"foot_{side}"]
            self.hard([block(f"calf_{side}", knee * 0.42 + ankle * 0.58, [0.062 * t, 0.12, 0.066 * t], round=0.03, taper=-0.25)], self.shell)
            elbow, wrist = self.at[f"lowerarm_{side}"], self.at[f"hand_{side}"]
            self.hard([limb(f"lowerarm_{side}", elbow * 0.7 + wrist * 0.3, elbow * 0.12 + wrist * 0.88, 0.048 * t, 0.064 * t)], self.shell)
            toe = self.at[f"ball_{side}"]
            self.hard([block(f"foot_{side}", [toe[0], 0.05, toe[2] - 0.08], [0.062 * t, 0.05, 0.13], round=0.03, taper=0.12)], self.shell)
        self.body.hands(self.joint, thick=1.1 * t)
        self.hard([limb("spine_01", self.at["pelvis"], self.at["spine_03"], 0.055 * t, 0.055 * t)], self.joint)
        self.hard([limb("neck_01", self.at["neck_01"] - [0, 0.05, 0], self.at["head"] + [0, 0.06, 0], 0.035 * t, 0.035 * t)], self.joint)


class Scrapper(Robot):
    """A battered street robot with one big eye."""
    proportions = {"spine": 0.9, "thigh": 0.9, "calf": 0.9}
    shell = "armor_red"

    def build(self):
        at = self.at
        self.limbs()
        ribs, c = at["spine_03"], self.body.skull
        self.hard([block("spine_03", ribs + [0, 0.02, 0.0], [0.19, 0.15, 0.135], round=0.06, taper=-0.12)], self.shell)
        self.hard([block("spine_03", ribs + [0, 0.0, 0.125], [0.11, 0.07, 0.022], round=0.015)], "armor_white")
        self.hard([block("spine_03", ribs + [x, 0.0, 0.147], [0.008, 0.045, 0.006], round=0.004) for x in (-0.06, -0.02, 0.02, 0.06)], "rubber", detail=0.006, melt=0.001)
        self.hard([block("pelvis", at["pelvis"] + [0, 0.0, 0], [0.135, 0.06, 0.1], round=0.035)], "gunmetal")
        self.hard([block("head", c + [0, 0.0, 0.0], [0.155, 0.115, 0.13], round=0.05)], self.shell)
        self.hard([block("head", c + [0, 0.095, 0.0], [0.16, 0.022, 0.135], round=0.018)], "armor_white")
        self.hard([limb("head", c + [0, 0, 0.11], c + [0, 0, 0.145], 0.085, 0.08)], "gunmetal", cuts=[plane(c + [0, 0, 0.142], [0, 0, 1])])
        self.hard([ball("head", c + [0, 0, 0.135], [0.06, 0.06, 0.03])], self.glow, detail=0.007)
        self.hard([limb("head", c + [0.1, 0.1, -0.03], c + [0.13, 0.25, -0.06], 0.009, 0.007), ball("head", c + [0.131, 0.26, -0.062], 0.02)], "gunmetal", detail=0.007)
        self.shoulder_plates(self.shell, "armor_white", 0.95, 0.02)


class Gunner(Robot):
    """A lookout robot: a wide visor and a tall fin."""
    proportions = {"spine": 1.0, "thigh": 1.03, "calf": 1.03}
    shell, glow = "armor_purple", "glow_pink"

    def build(self):
        at = self.at
        self.limbs()
        ribs, c = at["spine_03"], self.body.skull
        self.hard([block("spine_03", ribs + [0, 0.04, 0.0], [0.17, 0.14, 0.11], round=0.06, taper=0.25)], self.shell)
        self.hard([ball("spine_03", ribs + [0, 0.05, 0.115], [0.055, 0.055, 0.03])], self.glow, detail=0.008)
        self.hard([block("pelvis", at["pelvis"], [0.11, 0.055, 0.09], round=0.035)], "armor_white")
        self.hard([gem("head", c, [0.115, 0.135, 0.145])], self.shell)
        self.hard([gem("head", c + [0, 0.005, 0.012], [0.126, 0.05, 0.148])], "rubber", cuts=[plane(c + [0, 0, 0.03], [0, 0, -1])])
        self.hard([gem("head", c + [0, 0.005, 0.016], [0.124, 0.022, 0.15])], self.glow, cuts=[plane(c + [0, 0, 0.06], [0, 0, -1])], detail=0.007)
        self.hard([block("head", c + [0, 0.14, -0.06], [0.016, 0.11, 0.09], (-25, 0, 0), round=0.012, taper=0.5)], "armor_white")
        self.shoulder_plates("armor_white", self.shell, 0.9, 0.02)


class Titan(Robot):
    """The boss: a construction mech gone wrong."""
    proportions = {"clavicle": 1.75, "upperarm": 1.05, "lowerarm": 1.05, "spine": 1.0, "thigh": 0.92, "calf": 0.95, "head": 0.55}
    shell, glow, limb_size = "armor_yellow", "glow_red", 1.9

    def build(self):
        at = self.at
        self.limbs()
        ribs = at["spine_03"]
        self.hard([block("spine_03", ribs + [0, 0.03, 0.0], [0.29, 0.19, 0.2], round=0.06, taper=0.08)], self.shell)
        self.hard([block("spine_03", ribs + [0, -0.02, 0.185], [0.17, 0.095, 0.035], round=0.02)], "gunmetal")
        self.hard([block("spine_03", ribs + [0, y, 0.222], [0.13, 0.012, 0.006], round=0.005) for y in (-0.07, -0.035, 0.0, 0.035)], self.glow, detail=0.008, melt=0.001)
        self.hard([block("spine_01", at["spine_01"] + [0, 0.02, 0], [0.16, 0.1, 0.13], round=0.05)], "gunmetal")
        self.hard([block("pelvis", at["pelvis"], [0.19, 0.085, 0.15], round=0.04)], self.shell)
        c = at["head"] + [0, 0.08, 0.09]
        self.hard([block("head", c, [0.115, 0.095, 0.115], round=0.035, taper=0.15)], "gunmetal")
        self.hard([block("head", c + [0, 0.055, 0.035], [0.13, 0.03, 0.12], (10, 0, 0), round=0.02)], self.shell)
        self.hard([block("head", c + [s * 0.05, 0.005, 0.108], [0.034, 0.014, 0.012], (0, 0, s * 14), round=0.009) for _, s in SIDES], self.glow, detail=0.006, melt=0.001)
        for side, s in SIDES:
            shoulder = at[f"upperarm_{side}"]
            self.hard([block(f"upperarm_{side}", shoulder + [s * 0.05, 0.06, 0], [0.15, 0.12, 0.165], (0, 0, -s * 10), round=0.05)], self.shell)
            self.hard([block(f"upperarm_{side}", shoulder + [s * 0.05, 0.02, 0], [0.156, 0.022, 0.171], (0, 0, -s * 10), round=0.012)], "rubber")
            self.hard([limb("spine_03", ribs + [s * 0.13, 0.1, -0.2], ribs + [s * 0.15, 0.36, -0.26], 0.045, 0.05)], "gunmetal", cuts=[plane(ribs + [s * 0.15, 0.36, -0.26], [0, 1, -0.2])])
            self.hard([ball("spine_03", ribs + [s * 0.15, 0.352, -0.258], [0.036, 0.012, 0.036])], "glow_orange", detail=0.008)
            hip, knee = at[f"thigh_{side}"], at[f"calf_{side}"]
            self.hard([block(f"thigh_{side}", (hip + knee) / 2, [0.095, 0.13, 0.1], round=0.035)], self.shell)


CHARACTERS = {"rook": Rook, "brick": Brick, "nova": Nova, "zip": Zip, "scrapper": Scrapper, "gunner": Gunner, "titan": Titan}
