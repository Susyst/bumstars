"""The recipe for each fighter: which body parts, clothes and armour they are made of, and in which paint."""
import numpy as np

from anatomy import SIDES, Sculptor
from clay import ball, block, limb, plane, sculpt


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

    def build(self):
        raise NotImplementedError

    # --- Pieces shared by armoured fighters ---

    def shoulder_plates(self, paint, trim, size=1.0, lift=0.035):
        for side, s in SIDES:
            c = self.at[f"upperarm_{side}"] + [s * 0.035, lift, 0]
            under = plane(c - [0, 0.035 * size, 0], [0, -1, 0])
            bone = f"upperarm_{side}"
            self.add([ball(bone, c, [0.125 * size, 0.105 * size, 0.125 * size], (0, 0, -s * 14))], paint, cuts=[under, ball(bone, c - [0, 0.03, 0], [0.108 * size, 0.09 * size, 0.108 * size], (0, 0, -s * 14))], keep=0.3)
            self.add([ball(bone, c, [0.131 * size, 0.108 * size, 0.131 * size], (0, 0, -s * 14))], trim, cuts=[under, plane(c - [0, 0.012 * size, 0], [0, 1, 0]), ball(bone, c - [0, 0.02, 0], [0.112 * size, 0.1 * size, 0.112 * size], (0, 0, -s * 14))], detail=0.01)

    def forearm_guards(self, paint, trim, thick=1.0):
        for side, s in SIDES:
            elbow, wrist = self.at[f"lowerarm_{side}"], self.at[f"hand_{side}"]
            along = wrist - elbow
            self.add([limb(f"lowerarm_{side}", elbow + along * 0.22, elbow + along * 0.92, 0.072 * thick, 0.056 * thick)], paint, cuts=[plane(elbow + along * 0.16, -along), plane(elbow + along * 0.95, along)])
            self.add([limb(f"lowerarm_{side}", elbow + along * 0.86, elbow + along * 0.9, 0.064 * thick, 0.062 * thick)], trim, detail=0.009, cuts=[plane(elbow + along * 0.82, -along), plane(elbow + along * 0.96, along)])

    def shin_guards(self, paint, trim, thick=1.0):
        for side, _ in SIDES:
            knee, ankle = self.at[f"calf_{side}"], self.at[f"foot_{side}"]
            down = ankle - knee
            self.add([limb(f"calf_{side}", knee + down * 0.16 + [0, 0, 0.012], knee + down * 0.9 + [0, 0, 0.02], 0.082 * thick, 0.066 * thick)], paint, cuts=[plane(knee + down * 0.08, [0, 1, 0]), plane(knee + down * 0.92, [0, -1, 0])])
            self.add([ball(f"calf_{side}", knee + [0, 0.005, 0.055], [0.058 * thick, 0.066 * thick, 0.036 * thick])], trim, detail=0.01)


class Rook(Character):
    """The tank: a friendly giant in white and blue power armour."""
    proportions = {"upperarm": 1.0, "clavicle": 1.18, "thigh": 1.0, "calf": 1.02, "spine": 1.03}

    def build(self):
        at, body = self.at, self.body
        body.head("skin_tan", jaw=1.18)
        body.eyes("blue", "dark_brown", tilt=16, size=0.88, brow_weight=1.35)
        body.mouth(0.003)
        c = body.skull
        # Short swept-back hair under an open helmet.
        self.add([ball("head", c + [0, 0.052, -0.02], [0.15, 0.135, 0.155]), limb("head", c + [-0.02, 0.15, 0.11], c + [0.05, 0.19, 0.03], 0.04, 0.045)], "dark_brown", melt=0.03, cuts=[plane(c + [0, 0.075, 0.09], [0, -0.75, 1])])
        self.add([ball("head", c + [0, 0.02, -0.03], [0.172, 0.17, 0.172])], "white", cuts=[block("head", c + [0, 0.0, 0.17], [0.125, 0.4, 0.14], round=0.05), ball("head", c + [0, 0.02, -0.02], [0.155, 0.158, 0.155]), plane(c + [0, 0.1, 0], [0, 1, -0.25]), plane(c + [0, -0.12, 0], [0, -1, 0])], keep=0.3)
        self.add([ball("head", c + [s * 0.168, 0.005, -0.02], [0.028, 0.055, 0.055]) for _, s in SIDES], "blue", detail=0.008)
        self.add([limb("head", c + [0.176, 0.03, -0.05], c + [0.19, 0.2, -0.09], 0.012, 0.007)], "yellow", detail=0.006)
        body.torso("navy", chest=1.12, waist=1.1)
        ribs = at["spine_03"]
        self.add([ball("spine_03", ribs + [0, 0.05, 0.005], [0.225, 0.17, 0.165]), block("spine_03", ribs + [0, 0.045, 0.1], [0.15, 0.1, 0.06], (-8, 0, 0), round=0.045)], "white", melt=0.05,
                 cuts=[plane(ribs + [0, -0.075, 0], [0, -1, 0]), ball("spine_03", at["neck_01"] + [0, 0.03, 0.02], [0.105, 0.09, 0.11])])
        self.add([block("spine_03", ribs + [s * 0.105, 0.075, 0.148], [0.05, 0.045, 0.02], (-10, s * 18, s * 8), round=0.014) for _, s in SIDES], "blue", detail=0.008, melt=0.005)
        self.add([ball("spine_03", ribs + [0, 0.03, 0.168], [0.036, 0.036, 0.018])], "glow_blue", detail=0.006)
        self.add([ball("spine_01", at["spine_02"] + [0, -0.035, 0.0], [0.155, 0.07, 0.125])], "steel", cuts=[plane(at["spine_02"] - [0, 0.08, 0], [0, -1, 0])])
        self.add([block("spine_03", ribs + [0, 0.06, -0.16], [0.13, 0.13, 0.055], round=0.04)], "blue")
        self.add([limb("spine_03", ribs + [s * 0.075, 0.13, -0.2], ribs + [s * 0.075, -0.03, -0.2], 0.036, 0.042) for _, s in SIDES], "light_grey", detail=0.01, melt=0.004)
        body.legs("navy", thick=1.12)
        for side, s in SIDES:
            hip, knee = at[f"thigh_{side}"], at[f"calf_{side}"]
            self.add([limb(f"thigh_{side}", hip * 0.72 + knee * 0.28 + [s * 0.02, 0, 0.005], hip * 0.25 + knee * 0.75 + [s * 0.012, 0, 0.012], 0.11, 0.09)], "white", cuts=[plane(hip * 0.8 + knee * 0.2, [0, 1, 0]), plane(hip * 0.2 + knee * 0.8, [0, -1, 0])])
            self.add([block("pelvis", at["pelvis"] + [s * 0.135, 0.0, 0.01], [0.045, 0.075, 0.075], (0, 0, s * 12), round=0.03)], "blue")
        body.belt("dark_steel", "yellow", width=0.165, depth=0.135)
        body.arms("navy", thick=1.15)
        self.shoulder_plates("white", "blue", 1.28)
        self.forearm_guards("white", "blue", 1.22)
        body.hands("dark_steel", thick=1.22)
        body.boots("white", "blue", thick=1.24, top=1.72)
        self.shin_guards("white", "yellow", 1.12)


class Brick(Character):
    """The bruiser: huge arms, a red mohawk and work clothes."""
    proportions = {"upperarm": 1.06, "lowerarm": 1.04, "clavicle": 1.25, "spine": 1.06, "thigh": 0.94, "calf": 0.94}

    def build(self):
        at, body = self.at, self.body
        body.head("skin_brown", jaw=1.3)
        body.eyes("orange", "ink", tilt=26, size=0.82, brow_weight=1.6)
        c = body.skull
        spikes = [([0, 0.12, 0.13], [0, 0.23, 0.17]), ([0, 0.15, 0.06], [0, 0.29, 0.07]), ([0, 0.15, -0.02], [0, 0.29, -0.05]), ([0, 0.11, -0.09], [0, 0.23, -0.17]), ([0, 0.04, -0.13], [0, 0.12, -0.24]), ([0, -0.04, -0.13], [0, 0.0, -0.22])]
        self.add([limb("head", c + a, c + b, 0.047, 0.012) for a, b in spikes], "red", melt=0.03, detail=0.01)
        self.add([ball("head", c + [0, 0.045, -0.01], [0.142, 0.13, 0.153])], "dark_brown", cuts=[plane(c + [0, 0.075, 0.07], [0, -0.6, 1])], keep=0.3)
        # Beard with a gap for the mouth.
        self.add([ball("head", c + [0, -0.098, 0.05], [0.125, 0.07, 0.1]), limb("head", c + [0, -0.12, 0.1], c + [0, -0.19, 0.12], 0.05, 0.022)] + [limb("head", c + [s * 0.125, -0.01, 0.01], c + [s * 0.1, -0.09, 0.05], 0.02, 0.04) for _, s in SIDES], "red", melt=0.03, detail=0.01,
                 cuts=[ball("head", c + [0, -0.068, 0.155], [0.036, 0.013, 0.05])])
        self.add([ball("head", c + [0, -0.068, 0.108], [0.034, 0.012, 0.02])], "eye_white", detail=0.005, outlined=False)
        body.torso("skin_brown", chest=1.32, waist=1.24, depth=1.1)
        cut_arms = [ball("spine_03", at[f"upperarm_{side}"] + [s * 0.0, 0.02, 0], [0.105, 0.17, 0.2]) for side, s in SIDES]
        body.torso("yellow", chest=1.32, waist=1.24, depth=1.1, grow=0.014, high=0.93, shoulders=False, cuts=cut_arms)
        for _, s in SIDES:
            front, back = at["spine_03"] + [s * 0.095, 0.13, 0.115], at["spine_03"] + [s * 0.09, 0.13, -0.13]
            low_front, low_back = at["pelvis"] + [s * 0.085, 0.07, 0.14], at["pelvis"] + [s * 0.05, 0.07, -0.13]
            top = at["neck_01"] + [s * 0.105, 0.012, 0.0]
            points = [low_front, at["spine_02"] + [s * 0.09, 0, 0.145], at["spine_03"] + [s * 0.098, 0.04, 0.165], front + [0, 0.03, 0.0], top, back, at["spine_02"] + [s * 0.07, 0, -0.125], low_back]
            bones = ["pelvis", "spine_02", "spine_03", "spine_03", "spine_03", "spine_02", "pelvis"]
            self.add([limb(b, p, q, 0.022, 0.022) for b, p, q in zip(bones, points, points[1:])], "dark_brown", detail=0.009, melt=0.01)
        body.legs("navy", thick=1.28, puff=0.03, end=1.62)
        body.belt("dark_brown", "steel", width=0.18, depth=0.158, height=0.05)
        for s in (-1, 1):
            self.add([block("pelvis", at["pelvis"] + [s * 0.165, 0.02, 0.03], [0.035, 0.05, 0.05], round=0.018)], "brown", detail=0.01)
        body.arms("skin_brown", thick=1.62)
        for side, s in SIDES:
            shoulder, elbow = at[f"upperarm_{side}"], at[f"lowerarm_{side}"]
            self.add([ball(f"upperarm_{side}", shoulder + [s * 0.02, 0.0, 0], [0.105, 0.112, 0.108]), ball(f"upperarm_{side}", shoulder * 0.45 + elbow * 0.55 + [0, 0.008, 0.018], [0.1, 0.084, 0.082])], "skin_brown", melt=0.04)
        # Tattoo band on one arm, heavy powered gloves on both.
        a, b = at["upperarm_l"], at["lowerarm_l"]
        self.add([ball("upperarm_l", a * 0.45 + b * 0.55 + [0, 0.008, 0.016], [0.106, 0.09, 0.088])], "teal", cuts=[plane(a * 0.5 + b * 0.5, a - b), plane(a * 0.38 + b * 0.62, b - a)], detail=0.009)
        self.forearm_guards("orange", "steel", 1.55)
        for side, s in SIDES:
            mid = (at[f"lowerarm_{side}"] + at[f"hand_{side}"]) / 2
            self.add([block(f"lowerarm_{side}", mid + [0, 0.1, 0], [0.065, 0.024, 0.04], round=0.014)], "steel", detail=0.009)
            self.add([block(f"lowerarm_{side}", mid + [0, 0.124, 0], [0.042, 0.008, 0.02], round=0.006)], "glow_orange", detail=0.006, outlined=False)
        body.hands("rubber", thick=1.5)
        body.boots("dark_brown", "rubber", thick=1.34, top=1.5, trim="orange")


class Nova(Character):
    """The inventor: twin buns, goggles and an oversized jacket."""
    proportions = {"spine": 0.93, "clavicle": 0.86, "upperarm": 0.93, "lowerarm": 0.95, "thigh": 1.02, "calf": 1.0}

    def build(self):
        at, body = self.at, self.body
        body.head("skin_light", jaw=0.92)
        body.eyes("teal", "purple", tilt=4, size=1.14, brow_weight=0.8, lashes=True)
        body.mouth(0.008)
        c = body.skull
        hair = "pink"
        face = [ball("head", c + [0, -0.045, 0.155], [0.112, 0.125, 0.12])]
        self.add([ball("head", c + [0, 0.045, -0.02], [0.162, 0.152, 0.165]), ball("head", c + [0, -0.05, -0.075], [0.125, 0.11, 0.1])]
                 + [limb("head", c + [s * 0.135, 0.03, 0.07], c + [s * 0.142, -0.125, 0.07], 0.034, 0.012) for _, s in SIDES], hair, melt=0.03, cuts=face, detail=0.01, keep=0.3)
        fringe = [([-0.02, 0.15, 0.11], [-0.075, 0.055, 0.153]), ([0.01, 0.15, 0.115], [-0.015, 0.062, 0.172]), ([0.03, 0.15, 0.11], [0.05, 0.06, 0.163]), ([0.07, 0.13, 0.1], [0.115, 0.035, 0.12]), ([-0.07, 0.13, 0.1], [-0.12, 0.03, 0.115])]
        self.add([limb("head", c + a, c + b, 0.045, 0.012) for a, b in fringe], hair, melt=0.018, detail=0.009)
        self.add([ball("head", c + [s * 0.135, 0.165, -0.045], 0.076) for _, s in SIDES], hair, detail=0.011)
        self.add([limb("head", c + [s * 0.1, 0.128, -0.035], c + [s * 0.112, 0.14, -0.038], 0.05, 0.05) for _, s in SIDES], "yellow", detail=0.01, melt=0.004)
        # Goggles pushed up on the forehead.
        up = c + [0, 0.112, 0]
        self.add([ball("head", up + [0, -0.01, -0.02], [0.172, 0.12, 0.176])], "rubber", cuts=[plane(up + [0, 0.016, 0], [0, 1, 0.35]), plane(up + [0, -0.016, 0], [0, -1, -0.35])], detail=0.01)
        for _, s in SIDES:
            spot = up + [s * 0.055, 0.012, 0.142]
            self.add([limb("head", spot, spot + [s * 0.004, 0.012, 0.03], 0.044, 0.042)], "white", detail=0.008, cuts=[plane(spot + [0, 0.012, 0.026], [0, 0.35, 1])])
            self.add([ball("head", spot + [s * 0.003, 0.01, 0.024], [0.033, 0.033, 0.014], (-20, 0, 0))], "glow_yellow", detail=0.006, outlined=False)
        body.torso("rubber", chest=0.8, waist=0.78, bust=0.9)
        body.legs("rubber", thick=0.86)
        body.legs("orange", thick=0.93, start=0.0, end=0.4, hips=True)
        ribs, neck = at["spine_03"], at["neck_01"]
        opening = [block("spine_03", ribs + [0, 0.02, 0.17], [0.052, 0.3, 0.12], round=0.02)]
        body.torso("white", chest=0.98, waist=1.0, bust=0.95, grow=0.022, low=0.36, cuts=opening + [ball("spine_03", neck + [0, 0.045, 0.0], [0.078, 0.07, 0.08])])
        body.torso("orange", chest=1.0, waist=1.06, grow=0.024, low=0.34, high=0.43, shoulders=False, cuts=opening)
        self.add([limb("spine_03", neck + [s * 0.05, 0.03, -0.05], neck + [s * 0.085, 0.022, 0.03], 0.034, 0.034) for _, s in SIDES] + [limb("spine_03", neck + [s * 0.085, 0.022, 0.03], neck + [s * 0.058, -0.045, 0.085], 0.034, 0.028) for _, s in SIDES], "orange", melt=0.02, detail=0.01)
        body.arms("white", thick=1.1, end=1.78, puff=0.034, hem="orange")
        for side, s in SIDES:
            a, b = at[f"upperarm_{side}"], at[f"lowerarm_{side}"]
            self.add([limb(f"upperarm_{side}", a * 0.55 + b * 0.45, a * 0.4 + b * 0.6, 0.083, 0.082)], "teal", detail=0.01, cuts=[plane(a * 0.55 + b * 0.45, a - b), plane(a * 0.4 + b * 0.6, b - a)])
        body.hands("rubber", thick=0.92)
        body.belt("yellow", "white", width=0.138, depth=0.12, height=0.035)
        self.add([block("thigh_r", at["thigh_r"] + [-0.095, -0.16, 0.0], [0.03, 0.06, 0.05], round=0.018)], "teal", detail=0.009)
        self.add([block("spine_03", ribs + [0, 0.02, -0.145], [0.085, 0.1, 0.05], round=0.035)], "teal")
        self.add([ball("spine_03", ribs + [0, 0.03, -0.192], [0.045, 0.045, 0.016])], "glow_yellow", detail=0.007)
        body.boots("white", "orange", thick=1.08, top=1.5, trim="teal")


class Zip(Character):
    """The gunner: a hooded courier with a glowing visor and fast shoes."""
    proportions = {"spine": 0.98, "clavicle": 0.94, "thigh": 1.05, "calf": 1.06, "upperarm": 0.98}

    def build(self):
        at, body = self.at, self.body
        body.head("skin_tan", jaw=0.96)
        body.mouth(0.009)
        c = body.skull
        hood_hole = [ball("head", c + [0, -0.02, 0.15], [0.118, 0.135, 0.13])]
        self.add([ball("head", c + [0, 0.035, -0.02], [0.172, 0.176, 0.175]), limb("head", c + [0, 0.12, -0.09], c + [0, 0.08, -0.22], 0.085, 0.025), ball("head", c + [0, -0.1, -0.03], [0.13, 0.085, 0.13])], "navy", melt=0.05, cuts=hood_hole, detail=0.011, keep=0.3)
        self.add([ball("head", c + [0, 0.035, -0.015], [0.176, 0.18, 0.172]), ball("head", c + [0, -0.1, -0.025], [0.133, 0.088, 0.132])], "lime", melt=0.05, detail=0.01, keep=0.3,
                 cuts=hood_hole + [plane(c + [0, 0.02, 0.085], [0, -0.12, -1])])
        self.add([limb("head", c + a, c + b, 0.034, 0.01) for a, b in [([0.02, 0.11, 0.1], [-0.06, 0.05, 0.158]), ([0.05, 0.11, 0.1], [0.02, 0.055, 0.17]), ([-0.04, 0.11, 0.09], [-0.1, 0.03, 0.13])]], "yellow", melt=0.015, detail=0.008)
        self.add([ball("head", c + [0, 0.002, 0.03], [0.137, 0.047, 0.132])], "rubber", cuts=[plane(c + [0, 0, 0.035], [0, 0, -1])], detail=0.008)
        self.add([ball("head", c + [0, 0.004, 0.034], [0.133, 0.033, 0.138])], "glow_blue", cuts=[plane(c + [0, 0, 0.055], [0, 0, -1])], detail=0.007, outlined=False)
        body.torso("light_grey", chest=0.95, waist=0.95)
        ribs, neck = at["spine_03"], at["neck_01"]
        zipper = [block("spine_03", ribs + [0, 0.1, 0.2], [0.035, 0.12, 0.14], round=0.02)]
        body.torso("navy", chest=1.02, waist=1.06, grow=0.018, low=0.16, cuts=zipper)
        self.add([block("spine_02", at["spine_02"] + [s * 0.072, 0.0, 0.103], [0.045, 0.04, 0.016], (0, s * 18, 0), round=0.012) for _, s in SIDES], "lime", detail=0.008, melt=0.003)
        self.add([ball("spine_03", neck + [0, 0.012, 0.0], [0.115, 0.062, 0.115])], "navy", detail=0.012)
        # One strap with a power pack, over the right shoulder.
        strap = [at["pelvis"] + [0.13, 0.13, 0.075], ribs + [0.03, 0.02, 0.142], neck + [-0.085, 0.01, 0.065], neck + [-0.09, 0.012, -0.03], ribs + [-0.02, 0.0, -0.13]]
        self.add([limb(b, p, q, 0.02, 0.02) for b, p, q in zip(["spine_02", "spine_03", "spine_03", "spine_03"], strap, strap[1:])], "yellow", detail=0.009, melt=0.01)
        self.add([block("spine_03", ribs + [0, 0.02, -0.15], [0.09, 0.105, 0.045], (0, 0, 20), round=0.025)], "dark_steel")
        self.add([block("spine_03", ribs + [0, 0.02, -0.196], [0.055, 0.016, 0.01], (0, 0, 20), round=0.008)], "glow_blue", detail=0.006, outlined=False)
        body.arms("navy", thick=1.04, end=0.72, puff=0.02, hem="lime")
        body.arms("light_grey", thick=0.96, start=0.5, end=2.0)
        body.hands("rubber", thick=0.98)
        body.legs("asphalt_dark", thick=1.06, puff=0.028, end=1.74)
        for side, s in SIDES:
            hip, knee, ankle = at[f"thigh_{side}"], at[f"calf_{side}"], at[f"foot_{side}"]
            self.add([block(f"thigh_{side}", hip * 0.4 + knee * 0.6 + [s * 0.088, 0, 0], [0.022, 0.065, 0.052], round=0.016)], "grey", detail=0.009)
            low = knee * 0.3 + ankle * 0.7
            self.add([limb(f"calf_{side}", low, low - [0, 0.03, 0], 0.082, 0.078)], "lime", detail=0.01, cuts=[plane(low + [0, 0.004, 0], [0, 1, 0]), plane(low - [0, 0.034, 0], [0, -1, 0])])
        body.belt("rubber", "lime", width=0.148, depth=0.12, height=0.04)
        body.boots("white", "lime", thick=1.06, top=1.8)


class Robot(Character):
    """Base class for machines: thin limbs with round joints."""
    shell, joint, glow = "red", "dark_steel", "glow_yellow"
    limb_size = 1.0

    def limbs(self):
        t = self.limb_size
        for side, s in SIDES:
            chain = [f"upperarm_{side}", f"lowerarm_{side}", f"hand_{side}"]
            for a, b in zip(chain, chain[1:]):
                self.add([limb(a, self.at[a], self.at[b], 0.03 * t, 0.03 * t)], self.joint, detail=0.01)
            self.add([ball(name, self.at[name], 0.05 * t) for name in chain], self.joint, detail=0.01, melt=0.003)
            chain = [f"thigh_{side}", f"calf_{side}", f"foot_{side}"]
            for a, b in zip(chain, chain[1:]):
                self.add([limb(a, self.at[a], self.at[b], 0.036 * t, 0.034 * t)], self.joint, detail=0.01)
            self.add([ball(name, self.at[name], 0.056 * t) for name in chain], self.joint, detail=0.01, melt=0.003)
            knee, ankle = self.at[f"calf_{side}"], self.at[f"foot_{side}"]
            self.add([block(f"calf_{side}", knee * 0.42 + ankle * 0.58, [0.062 * t, 0.12, 0.066 * t], round=0.03, taper=-0.25)], self.shell)
            elbow, wrist = self.at[f"lowerarm_{side}"], self.at[f"hand_{side}"]
            self.add([limb(f"lowerarm_{side}", elbow * 0.7 + wrist * 0.3, elbow * 0.12 + wrist * 0.88, 0.048 * t, 0.064 * t)], self.shell)
            toe = self.at[f"ball_{side}"]
            self.add([block(f"foot_{side}", [toe[0], 0.05, toe[2] - 0.08], [0.062 * t, 0.05, 0.13], round=0.03, taper=0.12)], self.shell)
        self.body.hands(self.joint, thick=1.1 * t)
        self.add([limb("spine_01", self.at["pelvis"], self.at["spine_03"], 0.055 * t, 0.055 * t)], self.joint)
        self.add([limb("neck_01", self.at["neck_01"] - [0, 0.05, 0], self.at["head"] + [0, 0.06, 0], 0.035 * t, 0.035 * t)], self.joint, detail=0.01)


class Scrapper(Robot):
    """A battered street robot with one big eye."""
    proportions = {"spine": 0.9, "thigh": 0.9, "calf": 0.9}
    shell = "red"

    def build(self):
        at = self.at
        self.limbs()
        ribs, c = at["spine_03"], self.body.skull
        self.add([block("spine_03", ribs + [0, 0.02, 0.0], [0.19, 0.15, 0.135], round=0.06, taper=-0.12)], self.shell)
        self.add([block("spine_03", ribs + [0, 0.0, 0.125], [0.11, 0.07, 0.022], round=0.015)], "light_grey", detail=0.009)
        self.add([block("spine_03", ribs + [x, 0.0, 0.147], [0.008, 0.045, 0.006], round=0.004) for x in (-0.06, -0.02, 0.02, 0.06)], "ink", detail=0.006, melt=0.001, outlined=False)
        self.add([block("pelvis", at["pelvis"] + [0, 0.0, 0], [0.135, 0.06, 0.1], round=0.035)], "dark_steel")
        self.add([block("head", c + [0, 0.0, 0.0], [0.155, 0.115, 0.13], round=0.05)], self.shell)
        self.add([block("head", c + [0, 0.095, 0.0], [0.16, 0.022, 0.135], round=0.018)], "light_grey", detail=0.01)
        self.add([limb("head", c + [0, 0, 0.11], c + [0, 0, 0.145], 0.085, 0.08)], "dark_steel", cuts=[plane(c + [0, 0, 0.142], [0, 0, 1])], detail=0.009)
        self.add([ball("head", c + [0, 0, 0.135], [0.06, 0.06, 0.03])], self.glow, detail=0.007, outlined=False)
        self.add([limb("head", c + [0.1, 0.1, -0.03], c + [0.13, 0.25, -0.06], 0.009, 0.007), ball("head", c + [0.131, 0.26, -0.062], 0.02)], "dark_steel", detail=0.007, melt=0.003)
        self.shoulder_plates(self.shell, "light_grey", 0.95, 0.02)


class Gunner(Robot):
    """A lookout robot: a wide visor and a tall fin."""
    proportions = {"spine": 1.0, "thigh": 1.03, "calf": 1.03}
    shell, glow = "purple", "glow_pink"

    def build(self):
        at = self.at
        self.limbs()
        ribs, c = at["spine_03"], self.body.skull
        self.add([block("spine_03", ribs + [0, 0.04, 0.0], [0.17, 0.14, 0.11], round=0.06, taper=0.25)], self.shell)
        self.add([ball("spine_03", ribs + [0, 0.05, 0.115], [0.055, 0.055, 0.03])], self.glow, detail=0.008)
        self.add([block("pelvis", at["pelvis"], [0.11, 0.055, 0.09], round=0.035)], "light_grey")
        self.add([ball("head", c, [0.12, 0.14, 0.15])], self.shell)
        self.add([ball("head", c + [0, 0.005, 0.012], [0.126, 0.05, 0.148])], "ink", cuts=[plane(c + [0, 0, 0.03], [0, 0, -1])], detail=0.009)
        self.add([ball("head", c + [0, 0.005, 0.016], [0.124, 0.022, 0.15])], self.glow, cuts=[plane(c + [0, 0, 0.06], [0, 0, -1])], detail=0.007, outlined=False)
        self.add([block("head", c + [0, 0.14, -0.06], [0.016, 0.11, 0.09], (-25, 0, 0), round=0.012, taper=0.5)], "light_grey", detail=0.009)
        self.shoulder_plates("light_grey", self.shell, 0.9, 0.02)


class Titan(Robot):
    """The boss: a construction mech gone wrong."""
    proportions = {"clavicle": 1.75, "upperarm": 1.05, "lowerarm": 1.05, "spine": 1.0, "thigh": 0.92, "calf": 0.95, "head": 0.55}
    shell, glow, limb_size = "yellow", "glow_red", 1.9

    def build(self):
        at = self.at
        self.limbs()
        ribs = at["spine_03"]
        self.add([block("spine_03", ribs + [0, 0.03, 0.0], [0.29, 0.19, 0.2], round=0.06, taper=0.08)], self.shell)
        self.add([block("spine_03", ribs + [0, -0.02, 0.185], [0.17, 0.095, 0.035], round=0.02)], "dark_steel")
        self.add([block("spine_03", ribs + [0, y, 0.222], [0.13, 0.012, 0.006], round=0.005) for y in (-0.07, -0.035, 0.0, 0.035)], self.glow, detail=0.008, melt=0.001, outlined=False)
        self.add([block("spine_01", at["spine_01"] + [0, 0.02, 0], [0.16, 0.1, 0.13], round=0.05)], "dark_steel")
        self.add([block("pelvis", at["pelvis"], [0.19, 0.085, 0.15], round=0.04)], self.shell)
        c = at["head"] + [0, 0.08, 0.09]
        self.add([block("head", c, [0.115, 0.095, 0.115], round=0.035, taper=0.15)], "dark_steel")
        self.add([block("head", c + [0, 0.055, 0.035], [0.13, 0.03, 0.12], (10, 0, 0), round=0.02)], self.shell, detail=0.01)
        self.add([block("head", c + [s * 0.05, 0.005, 0.108], [0.034, 0.014, 0.012], (0, 0, s * 14), round=0.009) for _, s in SIDES], self.glow, detail=0.006, melt=0.001, outlined=False)
        for side, s in SIDES:
            shoulder = at[f"upperarm_{side}"]
            self.add([block(f"upperarm_{side}", shoulder + [s * 0.05, 0.06, 0], [0.15, 0.12, 0.165], (0, 0, -s * 10), round=0.05)], self.shell)
            self.add([block(f"upperarm_{side}", shoulder + [s * 0.05, 0.02, 0], [0.156, 0.022, 0.171], (0, 0, -s * 10), round=0.012)], "ink", detail=0.012)
            self.add([limb("spine_03", ribs + [s * 0.13, 0.1, -0.2], ribs + [s * 0.15, 0.36, -0.26], 0.045, 0.05)], "dark_steel", cuts=[plane(ribs + [s * 0.15, 0.36, -0.26], [0, 1, -0.2])])
            self.add([ball("spine_03", ribs + [s * 0.15, 0.352, -0.258], [0.036, 0.012, 0.036])], "glow_orange", detail=0.008, outlined=False)
            hip, knee = at[f"thigh_{side}"], at[f"calf_{side}"]
            self.add([block(f"thigh_{side}", (hip + knee) / 2, [0.095, 0.13, 0.1], round=0.035)], self.shell)


CHARACTERS = {"rook": Rook, "brick": Brick, "nova": Nova, "zip": Zip, "scrapper": Scrapper, "gunner": Gunner, "titan": Titan}
