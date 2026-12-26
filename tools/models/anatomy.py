"""Body parts that several fighters share: muscles, hands, sleeves, trousers and boots. Heads are in head.py."""
import numpy as np

from clay import ball, block, limb, plane, sculpt, strut

SIDES = (("l", 1.0), ("r", -1.0))


class Sculptor:
    """Collects the painted parts of one fighter."""

    def __init__(self, skeleton):
        self.at = skeleton
        self.parts = []

    def add(self, lumps, paint, **options):
        self.parts.append(sculpt(lumps, paint, self.at.names, **options))

    @property
    def skull(self):
        """The middle of the head."""
        return self.at["head"] + [0, 0.135, 0.02]

    # --- Arms ---

    def hands(self, paint, thick=1.0, knuckle_plate=None):
        for side, _ in SIDES:
            at = lambda name: self.at[f"{name}_{side}"]
            fingers = ("index", "middle", "ring", "pinky")
            lumps = [limb(f"hand_{side}", at("hand") * 0.75 + at(f"{f}_01") * 0.25, at(f"{f}_01"), 0.0205 * thick, 0.0175 * thick) for f in fingers]
            for finger in fingers:
                r = (0.0155 if finger != "pinky" else 0.0135) * thick
                one, two, three = at(f"{finger}_01"), at(f"{finger}_02"), at(f"{finger}_03")
                lumps += [limb(f"{finger}_01_{side}", one, two, r * 1.06, r * 0.92), limb(f"{finger}_02_{side}", two, three, r, r * 0.86),
                          limb(f"{finger}_03_{side}", three, three + (three - two) * 0.8, r * 0.93, r * 0.76)]
            t1, t2, t3 = at("thumb_01"), at("thumb_02"), at("thumb_03")
            lumps += [limb(f"thumb_01_{side}", t1, t2, 0.022 * thick, 0.018 * thick), limb(f"thumb_02_{side}", t2, t3, 0.0185 * thick, 0.016 * thick),
                      limb(f"thumb_03_{side}", t3, t3 + (t3 - t2) * 0.7, 0.0165 * thick, 0.0125 * thick)]
            self.add(lumps, paint, melt=0.004, detail=0.006, keep=0.18, sharp=45)
            if knuckle_plate:
                back = (at("middle_01") + at("ring_01")) / 2 * 0.62 + at("hand") * 0.38
                self.add([block(f"hand_{side}", back + [0, 0.021 * thick, 0], [0.036 * thick, 0.009 * thick, 0.041 * thick], round=0.008)], knuckle_plate, detail=0.005)

    def _along_arm(self, side):
        """A function from 0 (shoulder) over 1 (elbow) to 2 (wrist) to a place."""
        shoulder, elbow, wrist = self.at[f"upperarm_{side}"], self.at[f"lowerarm_{side}"], self.at[f"hand_{side}"]
        return lambda t: shoulder + (elbow - shoulder) * t if t <= 1 else elbow + (wrist - elbow) * (t - 1)

    def bare_arms(self, paint, thick=1.0, sides="lr"):
        """Muscle by muscle: shoulder, biceps, triceps and forearm."""
        for side in sides:
            point, s = self._along_arm(side), 1 if side == "l" else -1
            upper, lower = f"upperarm_{side}", f"lowerarm_{side}"
            self.add([limb(upper, point(0), point(1), 0.036 * thick, 0.034 * thick), ball(upper, point(0.12) + [0, 0.012 * thick, 0], [0.088, 0.056 * thick, 0.062 * thick], (0, 0, -s * 12)),
                      ball(upper, point(0.55) + [0, 0.004, 0.019 * thick], [0.088, 0.036 * thick, 0.034 * thick]), ball(upper, point(0.45) - [0, 0.004, 0.024 * thick], [0.1, 0.038 * thick, 0.034 * thick]),
                      limb(lower, point(1), point(2), 0.034 * thick, 0.026 * thick, 1.1), ball(lower, point(1.24) + [0, 0.01, 0.013 * thick], [0.095, 0.034 * thick, 0.031 * thick]),
                      ball(lower, point(1.28) - [0, 0.004, 0.016 * thick], [0.1, 0.033 * thick, 0.03 * thick])], paint, melt=0.011 * thick, detail=0.008, sharp=50, keep=0.18)

    def sleeves(self, paint, thick=1.0, start=0.0, end=2.0, puff=0.0, sides="lr", hem=None):
        """Creased cloth. 0 is the shoulder, 1 the elbow, 2 the wrist. puff widens its end."""
        for side in sides:
            point = self._along_arm(side)
            width = lambda t: thick * float(np.interp(t, [0, 0.35, 0.95, 1.25, 2.0], [0.064, 0.060, 0.047, 0.05, 0.036])) + puff * (t - start) / max(end - start, 0.01)
            stops = [start] + [t for t in (0.35, 1.0, 1.25) if start < t < end] + [end]
            bone = lambda t: f"upperarm_{side}" if t < 1 else f"lowerarm_{side}"
            lumps = [limb(bone(a), point(a), point(b), width(a), width(b)) for a, b in zip(stops, stops[1:])]
            out = point(2) - point(0)
            out /= np.linalg.norm(out)
            self.add(lumps, paint, melt=0.012, wrinkles=0.013, detail=0.009, fold_size=0.065, sharp=60, cuts=[plane(point(end), out)] + ([plane(point(start), -out)] if start > 0.2 else []))
            if hem:
                self.add([strut(bone(end - 0.01), point(end) - out * 0.02, point(end) + out * 0.012, width(end) + 0.007, width(end) + 0.007, 12)], hem, detail=0.007)

    # --- Legs ---

    def trousers(self, paint, thick=1.0, end=2.0, puff=0.0, wrinkles=0.012):
        """0 is the hip, 1 the knee, 2 the ankle. Each leg has its own copy of the hips, so that wide trousers don't grow together."""
        for side, _ in SIDES:
            hip, knee, ankle = self.at[f"thigh_{side}"], self.at[f"calf_{side}"], self.at[f"foot_{side}"]
            point = lambda t: hip + (knee - hip) * t if t <= 1 else knee + (ankle - knee) * (t - 1)
            width = lambda t: thick * float(np.interp(t, [0, 0.3, 1.0, 1.35, 2.0], [0.094, 0.09, 0.06, 0.064, 0.044])) + puff * max(t - 0.6, 0)
            stops = [0.0] + [t for t in (0.3, 1.0, 1.35) if t < end] + [end]
            lumps = [limb(f"thigh_{side}" if a < 1 else f"calf_{side}", point(a), point(b), width(a), width(b)) for a, b in zip(stops, stops[1:])]
            lumps.append(block("pelvis", self.at["pelvis"] + [0, 0.025, 0.012], [0.138 * thick, 0.085, 0.1 * thick], round=0.05))
            self.add(lumps, paint, melt=0.018, wrinkles=wrinkles, fold_size=0.075, sharp=60, cuts=[plane(point(end), [0, -1, 0])])

    def knee_pads(self, paint, strap, thick=1.0):
        for side, _ in SIDES:
            knee = self.at[f"calf_{side}"]
            self.add([strut(f"calf_{side}", knee + [0, y, 0.004], knee + [0, y + 0.02, 0.004], 0.07 * thick, 0.07 * thick, 12) for y in (-0.05, 0.03)], strap, detail=0.008, melt=0.002)
            self.add([block(f"calf_{side}", knee + [0, 0.004, 0.058 * thick], [0.048 * thick, 0.06, 0.022], (-4, 0, 0), round=0.02, taper=-0.15), block(f"calf_{side}", knee + [0, 0.004, 0.075 * thick], [0.026 * thick, 0.036, 0.016], round=0.012)], paint, detail=0.007, melt=0.004)

    def boots(self, paint, sole, thick=1.0, top=1.45, trim=None, toe_cap=None):
        """Heavy lace-up boots with a thick, stepped sole."""
        for side, s in SIDES:
            knee, ankle, toe = self.at[f"calf_{side}"], self.at[f"foot_{side}"], self.at[f"ball_{side}"]
            shin = knee + (ankle - knee) * (top - 1)
            r = 0.055 * thick
            calf, foot, front = f"calf_{side}", f"foot_{side}", f"ball_{side}"
            self.add([strut(calf, ankle + [0, 0.03, 0.004], shin, r * 0.98, r * 1.3, 10), block(foot, [ankle[0], 0.085, ankle[2] - 0.004], [r * 0.95, 0.055, r * 1.15], round=0.03),
                      block(foot, [ankle[0], 0.09, ankle[2] + 0.075], [r * 0.88, 0.05, 0.085], (24, 0, 0), round=0.035), block(front, [toe[0] + s * 0.004, 0.066, toe[2] + 0.02], [r * 0.95, 0.036, 0.075], (6, 0, 0), round=0.03)],
                     paint, melt=0.022, detail=0.008, sharp=38, cuts=[plane([0, 0.025, 0], [0, -1, 0]), plane(shin, [0, 1, 0])])
            self.add([block(foot, [ankle[0], 0.02, ankle[2] + 0.005], [r * 1.06, 0.022, 0.075], round=0.009), block(foot, [ankle[0], 0.026, ankle[2] + 0.1], [r * 0.95, 0.014, 0.08], round=0.006),
                      block(front, [toe[0] + s * 0.004, 0.02, toe[2] + 0.03], [r * 1.06, 0.022, 0.076], round=0.014)], sole, melt=0.003, detail=0.007, keep=0.18)
            for i in range(3):   # laces
                spot = [ankle[0], 0.112 + i * 0.035, ankle[2] + 0.115 - i * 0.032]
                self.add([strut(foot if i < 2 else calf, spot - np.array([r * 0.55, 0, 0]), spot + np.array([r * 0.55, 0, 0]), 0.0085, 0.0085, 6)], sole, detail=0.0045, keep=0.35)
            if toe_cap:
                self.add([block(front, [toe[0] + s * 0.004, 0.068, toe[2] + 0.055], [r * 1.02, 0.036, 0.05], (8, 0, 0), round=0.022)], toe_cap, detail=0.007)
            if trim:
                self.add([strut(calf, shin - [0, 0.022, 0], shin + [0, 0.012, 0], r * 1.42, r * 1.45, 10)], trim, detail=0.008)

    # --- Body ---

    def torso(self, paint, chest=1.0, waist=1.0, low=0.0, high=1.0, grow=0.0, cuts=(), bust=0.0, shoulders=True, depth=1.0, wrinkles=0.0, muscles=0.0):
        """Everything between hips and neck. low and high trim it: 0 is the hips, 1 the neck. muscles shows chest and stomach."""
        pelvis, ribs, neck = self.at["pelvis"], self.at["spine_03"], self.at["neck_01"]
        lumps = [block("pelvis", pelvis + [0, 0.045, 0.012], [0.125 * waist, 0.09, 0.09 * waist], round=0.05), ball("spine_01", self.at["spine_02"] + [0, 0, 0.004], [0.112 * waist, 0.13, 0.085 * waist * depth]),
                 block("spine_03", ribs + [0, 0.05, -0.004], [0.15 * chest, 0.115, 0.088 * chest * depth], round=0.055, taper=-0.1)]
        if bust:
            lumps += [ball("spine_03", ribs + [s * 0.056, 0.015, 0.066], [0.056 * bust, 0.054 * bust, 0.05 * bust]) for _, s in SIDES]
        if shoulders:
            lumps += [limb(f"clavicle_{side}", neck + [s * 0.035, 0.02, 0.0], self.at[f"upperarm_{side}"] + [-s * 0.01, 0.004, 0], 0.04 * chest, 0.056 * chest) for side, s in SIDES]
        shape = []
        if muscles:
            m = muscles * chest
            shape = [block("spine_03", ribs + [s * 0.069 * m, 0.068, 0.082 * chest * depth], [0.066 * m, 0.05 * m, 0.026 * m], (-10, s * 14, s * 6), round=0.024) for _, s in SIDES]
            shape += [block("spine_02" if y > -0.08 else "spine_01", ribs + [s * 0.033 * waist, y, 0.083 * waist * depth + 0.006], [0.027 * waist, 0.024, 0.017], (0, s * 10, 0), round=0.013) for _, s in SIDES for y in (-0.035, -0.09, -0.145)]
        base, top = pelvis[1] - 0.05, neck[1] + 0.02
        trims = [plane([0, base + (top - base) * low, 0], [0, -1, 0])] if low > 0 else []
        if high < 1:
            trims.append(plane([0, base + (top - base) * high, 0], [0, 1, 0]))
        self.add(lumps, paint, melt=0.04, muscles=shape, grow=grow, cuts=[*trims, *cuts], wrinkles=wrinkles, fold_size=0.1, sharp=55)

    def belt(self, paint, buckle, width=0.132, depth=0.106, height=0.062):
        c = self.at["pelvis"] + [0, height, 0.012]
        self.add([strut("pelvis", c - [0, 0.021, 0], c + [0, 0.021, 0], width, width, 16, depth / width)], paint, detail=0.008)
        self.add([block("pelvis", c + [0, 0, depth], [0.032, 0.026, 0.012], round=0.007)], buckle, detail=0.005, cuts=[block("pelvis", c + [0, 0, depth + 0.012], [0.018, 0.013, 0.006], round=0.002)])

    def pouch(self, bone, spot, half, paint, flap, turn=(0, 0, 0)):
        """A small bag with a lid."""
        spot, half = np.asarray(spot, float), np.asarray(half, float)
        self.add([block(bone, spot, half, turn, round=0.009)], paint, detail=0.007)
        self.add([block(bone, spot + [0, half[1] * 0.62, 0], half * [1.08, 0.42, 1.12], turn, round=0.007)], flap, detail=0.007)
