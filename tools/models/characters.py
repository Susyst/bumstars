"""The recipe for each fighter: which body parts, clothes and armour they are made of, and in which paint."""
import numpy as np

from anatomy import SIDES, Sculptor
from clay import ball, block, limb, pebble, plane, tube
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
    """A shield bearer in white and blue armour, with an open helmet."""
    proportions = {"upperarm": 1.0, "clavicle": 1.22, "thigh": 1.0, "calf": 1.02, "spine": 1.03}

    def build(self):
        at, body = self.at, self.body
        head = Head(body, 1.16)
        head.face("skin_tan", jaw=1.08, chin=1.14, brow=1.1, neck=1.12)
        head.eyes("eye_blue", squint=0.0018)
        head.brows("hair_brown", 1.35, 0.003)
        head.mouth("lips", 1.05, 0.85)
        shell = lambda grow: pebble("head", head.at(0, 0.034, -0.012), np.array([0.1, 0.112, 0.119]) * head.scale + grow, square=2.3)
        window = [head.block(0, -0.045, 0.12, 0.059, 0.09, 0.085, round=0.035), head.plane(0, -0.075, 0, 0, -1, 0.35)]
        self.plate([shell(0)], "armor_white", cuts=[shell(-0.016), *window], detail=0.008, keep=0.14)
        self.plate([shell(0.007)], "armor_blue", cuts=[shell(-0.004), head.plane(0.019, 0, 0, 1, 0, 0), head.plane(-0.019, 0, 0, -1, 0, 0), *window], detail=0.008)
        self.plate([tube("head", head.at(s * 0.09, 0.004, -0.008), head.at(s * 0.112, 0.004, -0.008), 0.036, 0.03, 0.01) for _, s in SIDES], "armor_blue", detail=0.008)
        body.torso("cloth_navy", chest=1.1, waist=1.08)
        ribs = at["spine_03"]
        collar = ball("spine_03", at["neck_01"] + [0, 0.055, 0.03], [0.105, 0.085, 0.11])
        self.plate([pebble("spine_03", ribs + [0, 0.045, 0.0], [0.215, 0.145, 0.148], square=2.8), *[pebble("spine_03", ribs + [s * 0.09, 0.065, 0.075], [0.1, 0.075, 0.08], (-6, s * 12, 0), 2.4) for _, s in SIDES]], "armor_white", melt=0.03, cuts=[collar, plane(ribs - [0, 0.07, 0], [0, -1, 0])])
        self.plate([tube("spine_03", ribs + [0, 0.02, 0.12], ribs + [0, 0.02, 0.17], 0.042, 0.036, 0.01)], "armor_blue")
        self.add([ball("spine_03", ribs + [0, 0.02, 0.166], [0.026, 0.026, 0.012])], "glow_blue", detail=0.006)
        self.plate([pebble("spine_01", at["spine_02"] + [0, -0.025, 0.006], [0.142, 0.085, 0.115])], "armor_blue")
        self.plate([pebble("spine_03", ribs + [0, 0.05, -0.15], [0.13, 0.14, 0.07])], "armor_blue")
        self.plate([limb("spine_03", ribs + [s * 0.07, 0.0, -0.205], ribs + [s * 0.07, 0.12, -0.2], 0.034, 0.03) for _, s in SIDES], "armor_white")
        body.trousers("cloth_navy", thick=1.1, end=1.14)
        self.thigh_plates("armor_white", 1.04)
        self.plate([pebble("pelvis", at["pelvis"] + [s * 0.145, 0.0, 0.01], [0.035, 0.085, 0.08], (0, 0, s * 12)) for _, s in SIDES], "armor_blue")
        body.belt("leather_dark", "brass", width=0.158, depth=0.13)
        body.sleeves("cloth_navy", thick=1.12, end=1.35)
        self.shoulder_caps("armor_white", "armor_blue", 1.18)
        self.forearm_guards("armor_white", "armor_blue", 1.18)
        body.hands("armor_dark", thick=1.18)
        body.boots("armor_white", "armor_dark", thick=1.14, top=1.75)
        self.shin_guards("armor_white", "armor_blue", 1.08)


class Brick(Character):
    """A scrapyard strongman: huge arms, a red mohawk and a short beard."""
    proportions = {"upperarm": 1.06, "lowerarm": 1.04, "clavicle": 1.3, "spine": 1.06, "thigh": 0.97, "calf": 0.97}

    def build(self):
        at, body = self.at, self.body
        skin, hair = "skin_brown", "hair_red"
        head = Head(body, 1.18)
        head.face(skin, jaw=1.18, chin=1.3, brow=1.25, nose=1.22, neck=1.45)
        head.eyes("eye_amber", 0.95, squint=0.0025)
        head.brows(hair, 1.6, 0.0045)
        head.mouth("lips", 1.05, 1.1)
        # One solid crest of hair, and a trimmed beard that follows the jaw.
        self.add([pebble("head", head.at(0, 0.098, -0.012), np.array([0.021, 0.088, 0.112]) * head.scale, (-12, 0, 0), 2.3)], hair, detail=0.007, keep=0.14)
        head.layer(hair, 0.0045, [head.plane(0, -0.05, 0.06, 0, 1, 0.32), head.plane(0, 0, -0.012, 0, 0, -1), head.ball(0, -0.066, 0.1, 0.027, 0.0125, 0.03)])
        self.add([head.limb((0, -0.0545, 0.0985), (s * 0.026, -0.061, 0.0895), 0.0052, 0.0042) for _, s in SIDES], hair, melt=0.004, detail=0.004)
        body.torso(skin, chest=1.3, waist=1.16, depth=1.12, muscles=True, neck_width=0.084)
        between, beside = block("pelvis", at["spine_03"], [0.096, 1, 1], round=0.0), [plane([s * 0.14, 0, 0], [s, 0, 0]) for _, s in SIDES]
        body.torso("leather_dark", chest=1.3, waist=1.16, depth=1.12, grow=0.011, low=0.12, cuts=[between, *beside], muscles=True)
        body.trousers("cloth_navy", thick=1.2, puff=0.03, end=1.62)
        body.knee_pads("armor_orange", 1.35, 0.022)
        body.belt("leather_dark", "brass", width=0.168, depth=0.14, height=0.05)
        body.bare_arms(skin, thick=1.5)
        self.forearm_guards("armor_orange", "armor_dark", 1.4)
        self.shoulder_caps("armor_orange", "armor_dark", 1.12, 0.045, "l")
        body.hands("leather_dark", thick=1.42)
        body.boots("brown", "rubber", thick=1.3, top=1.5, trim="armor_orange")


class Nova(Character):
    """An engineer with a ponytail, goggles and a cropped jacket."""
    proportions = {"spine": 0.95, "clavicle": 0.86, "upperarm": 0.94, "lowerarm": 0.96, "thigh": 1.03, "calf": 1.02}

    def build(self):
        at, body = self.at, self.body
        skin, hair = "skin_light", "hair_pink"
        head = Head(body, 1.13)
        head.face(skin, jaw=0.9, chin=0.86, brow=0.72, nose=0.82, neck=0.8)
        head.eyes("eye_teal", 1.18, 0.0035, 1.35)
        head.brows(hair, 0.8, 0.0, 0.004)
        head.mouth("lips", 0.88, 1.25, 0.0018)
        face = [head.block(0, -0.052, 0.11, 0.064, 0.105, 0.085, round=0.045)]
        self.add([head.ball(0, 0.044, -0.017, 0.092, 0.098, 0.108), head.ball(0, -0.005, -0.045, 0.082, 0.075, 0.07)], hair, melt=0.03, cuts=[*face, head.plane(0, -0.055, 0, 0, -1, -0.2)], detail=0.008, keep=0.14)
        # A fringe swept to one side, a lock by each ear and the ponytail: a few large, smooth shapes.
        fringe = [((0.04, 0.115, 0.055), (-0.03, 0.075, 0.1), 0.024, 0.018), ((-0.03, 0.075, 0.1), (-0.075, 0.025, 0.077), 0.018, 0.006), ((0.045, 0.11, 0.055), (0.082, 0.03, 0.066), 0.022, 0.007)]
        self.add([head.limb(a, b, ra, rb) for a, b, ra, rb in fringe], hair, melt=0.022, detail=0.007, keep=0.14)
        self.add([head.limb((s * 0.082, 0.03, 0.04), (s * 0.078, -0.075, 0.052), 0.014, 0.004) for _, s in SIDES], hair, detail=0.006)
        tail = [((0, 0.095, -0.1), (0, 0.105, -0.16), 0.022, 0.036), ((0, 0.105, -0.16), (0, 0.02, -0.215), 0.036, 0.04), ((0, 0.02, -0.215), (0, -0.13, -0.2), 0.04, 0.007)]
        self.add([head.limb(a, b, ra, rb) for a, b, ra, rb in tail], hair, melt=0.03, detail=0.01)
        self.plate([tube("head", head.at(0, 0.093, -0.098), head.at(0, 0.099, -0.124), 0.031, 0.031, 0.008)], "armor_orange", detail=0.007)
        self.add([head.ball(0, 0.062, -0.013, 0.098, 0.09, 0.114)], "leather_dark", cuts=[head.plane(0, 0.094, 0.08, 0, 1, 0.45), head.plane(0, 0.072, 0.08, 0, -1, -0.45)], detail=0.007)
        for _, s in SIDES:
            a, b = head.at(s * 0.035, 0.08, 0.085), head.at(s * 0.038, 0.09, 0.122)
            self.plate([tube("head", a, b, 0.034, 0.031, 0.008)], "armor_white", detail=0.007)
            self.add([ball("head", b, [0.024, 0.024, 0.008], (-14, 0, 0))], "glow_yellow", detail=0.005)
        body.torso("cloth_black", chest=0.82, waist=0.78, bust=0.86)
        body.trousers("cloth_grey", thick=0.92)
        body.knee_pads("armor_teal", 0.95)
        ribs, neck = at["spine_03"], at["neck_01"]
        opening = [block("spine_03", ribs + [0, 0.0, 0.17], [0.045, 0.4, 0.14], round=0.02)]
        body.torso("cloth_white", chest=0.97, waist=1.0, bust=0.9, grow=0.018, low=0.33, cuts=opening + [ball("spine_03", neck + [0, 0.05, 0.02], [0.078, 0.07, 0.085])])
        body.torso("cloth_orange", chest=0.98, waist=1.04, grow=0.022, low=0.3, high=0.38, shoulders=False, cuts=opening)
        self.add([limb("spine_03", neck + [s * 0.055, 0.035, -0.055], neck + [s * 0.088, 0.028, 0.03], 0.027, 0.027) for _, s in SIDES] + [limb("spine_03", neck + [s * 0.088, 0.028, 0.03], neck + [s * 0.056, -0.055, 0.092], 0.027, 0.02) for _, s in SIDES] + [limb("spine_03", neck + [-0.055, 0.035, -0.055], neck + [0.055, 0.035, -0.055], 0.027, 0.027)], "cloth_orange", melt=0.02, detail=0.009)
        body.sleeves("cloth_white", thick=1.1, end=1.75, puff=0.024, hem="cloth_orange")
        self.shoulder_caps("armor_teal", "armor_dark", 0.8, 0.026)
        body.hands("leather_dark", thick=0.96)
        body.belt("leather_dark", "brass", width=0.132, depth=0.11, height=0.035)
        body.pouch("pelvis", at["pelvis"] + [0.132, 0.0, 0.03], [0.026, 0.045, 0.045], "brown", (0, 0, 6))
        self.plate([pebble("spine_03", ribs + [0, 0.02, -0.14], [0.092, 0.115, 0.06])], "armor_teal")
        self.add([ball("spine_03", ribs + [0, 0.045, -0.194], [0.032, 0.032, 0.012])], "glow_yellow", detail=0.007)
        body.boots("leather_dark", "rubber", thick=1.04, top=1.45, trim="cloth_orange", toe_cap="armor_teal")


class Zip(Character):
    """A street courier with short swept hair, a visor and a high collar."""
    proportions = {"spine": 0.98, "clavicle": 0.98, "thigh": 1.05, "calf": 1.06, "upperarm": 0.98}

    def build(self):
        at, body = self.at, self.body
        head = Head(body, 1.14)
        head.face("skin_tan", jaw=1.0, chin=1.0, neck=0.95)
        head.brows("hair_black", 1.1, 0.002)
        head.mouth("lips", 1.0, 0.9, 0.0025)
        face = [head.block(0, -0.05, 0.115, 0.066, 0.103, 0.085, round=0.04)]
        head.layer("hair_black", 0.007, [*face, head.plane(0, -0.03, 0, 0, -1, -0.5)])
        quiff = [((-0.035, 0.105, 0.045), (0.05, 0.12, 0.062), 0.03, 0.022), ((-0.03, 0.115, 0.0), (0.05, 0.125, 0.01), 0.034, 0.026), ((-0.03, 0.1, -0.05), (0.04, 0.105, -0.05), 0.036, 0.03)]
        self.add([head.limb(a, b, ra, rb) for a, b, ra, rb in quiff], "hair_black", melt=0.06, detail=0.009, keep=0.12)
        # The visor wraps around the eyes.
        self.plate([head.block(0, 0.002, 0.036, 0.0865, 0.025, 0.074, round=0.022)], "armor_dark", detail=0.007, keep=0.16)
        self.add([head.block(0, 0.002, 0.041, 0.083, 0.015, 0.074, round=0.0148)], "glow_blue", detail=0.006, cuts=[head.plane(0, 0, 0.05, 0, 0, -1)], keep=0.16)
        body.torso("cloth_navy", chest=1.0, waist=1.0, grow=0.008)
        ribs, neck = at["spine_03"], at["neck_01"]
        self.add([tube("spine_03", neck + [0, -0.03, 0.005], neck + [0, 0.085, 0.03], 0.09, 0.083, 0.02)], "cloth_navy", cuts=[tube("spine_03", neck + [0, 0.04, 0.026], neck + [0, 0.12, 0.036], 0.071, 0.073, 0.004)])
        self.add([tube("spine_03", neck + [0, 0.068, 0.026], neck + [0, 0.088, 0.031], 0.087, 0.086, 0.009)], "armor_lime", detail=0.008, cuts=[tube("spine_03", neck + [0, 0.04, 0.026], neck + [0, 0.12, 0.036], 0.071, 0.073, 0.004)])
        self.plate([pebble("spine_03", ribs + [0, 0.02, 0.066], [0.118, 0.11, 0.052], (-3, 0, 0), 3.2)], "armor_dark")
        self.add([block("spine_03", ribs + [0, 0.065, 0.114], [0.06, 0.008, 0.008], round=0.007)], "glow_blue", detail=0.006)
        self.plate([pebble("spine_03", ribs + [0, 0.02, -0.12], [0.11, 0.125, 0.065])], "armor_dark")
        self.add([block("spine_03", ribs + [0, 0.02, -0.181], [0.05, 0.01, 0.01], round=0.009)], "armor_lime", detail=0.007)
        body.sleeves("cloth_navy", thick=1.08, end=1.3)
        self.shoulder_caps("armor_dark", "armor_lime", 0.86, 0.026)
        self.forearm_guards("armor_dark", "armor_lime", 0.94)
        body.hands("leather_dark", thick=1.0)
        body.trousers("cloth_black", thick=1.03, puff=0.012, end=1.8)
        body.knee_pads("armor_dark", 1.05)
        for side, s in SIDES:
            hip, knee = at[f"thigh_{side}"], at[f"calf_{side}"]
            body.pouch(f"thigh_{side}", hip * 0.55 + knee * 0.45 + [s * 0.092, 0, 0], [0.022, 0.062, 0.05], "cloth_grey", (0, 0, s * 3))
        body.belt("leather_dark", "armor_lime", width=0.142, depth=0.115, height=0.04)
        body.boots("armor_white", "armor_lime", thick=1.06, top=1.68, trim="armor_dark")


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
