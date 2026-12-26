"""Body parts that several fighters share: heads, hands, sleeves, trousers and boots."""
import numpy as np

from clay import ball, block, limb, plane, sculpt

SIDES = (("l", 1.0), ("r", -1.0))
UP, FRONT = np.array([0, 1.0, 0]), np.array([0, 0, 1.0])


class Sculptor:
    """Collects the painted parts of one fighter."""

    def __init__(self, skeleton):
        self.at = skeleton
        self.parts = []

    def add(self, lumps, paint, **options):
        self.parts.append(sculpt(lumps, paint, self.at.names, **options))

    # --- Head ---

    @property
    def skull(self):
        """The middle of the head."""
        return self.at["head"] + [0, 0.135, 0.02]

    def head(self, skin, jaw=1.0):
        c = self.skull
        self.add([ball("head", c + [0, 0.03, -0.005], [0.137, 0.142, 0.148]), ball("head", c + [0, -0.052, 0.035], [0.098 * jaw, 0.088, 0.1]),
                  ball("head", c + [0, -0.118, 0.072], [0.042 * jaw, 0.03, 0.038]), ball("head", c + [0, -0.03, 0.148], [0.014, 0.017, 0.018])], skin, melt=0.05, detail=0.009)
        self.add([ball("head", c + [s * 0.135, -0.018, 0.0], [0.02, 0.04, 0.028], (0, s * 20, 0)) for _, s in SIDES], skin, melt=0.01, detail=0.006)
        self.add([limb("neck_01", self.at["neck_01"] - [0, 0.05, 0], self.at["head"] + [0, 0.05, 0.01], 0.057 * jaw, 0.052 * jaw)], skin, detail=0.01)

    def eyes(self, iris, brow, tilt=8.0, size=1.0, brow_weight=1.0, lashes=False):
        """Large cartoon eyes: flat discs that lie on the curve of the face."""
        c = self.skull
        for _, s in SIDES:
            spot, turn = c + [s * 0.055, -0.004, 0.1385], (0, s * 20, 0)

            def disc(offset, radii, paint, depth):
                self.add([ball("head", spot + [offset[0], offset[1], depth - abs(offset[0]) * 0.1], [radii[0] * size, radii[1] * size, 0.006], turn)], paint, detail=0.0035, melt=0.001, keep=0.4, outlined=False)

            disc((0, 0.005), (0.034, 0.038), "ink", -0.0035)
            disc((0, -0.002), (0.030, 0.0325), "eye_white", -0.0012)
            disc((-s * 0.003, -0.001), (0.0235, 0.0295), iris, 0.0012)
            disc((-s * 0.003, -0.001), (0.0125, 0.0185), "ink", 0.0032)
            disc((s * 0.006, 0.013), (0.0065, 0.008), "eye_white", 0.0052)
            if lashes:
                self.add([limb("head", spot + [s * 0.026, 0.03, -0.008], spot + [s * 0.046, 0.045, -0.018], 0.007, 0.002)], "ink", detail=0.0035, outlined=False)
            inner, outer = spot + [-s * 0.026, 0.05 - tilt * 0.0012, 0.0045], spot + [s * 0.034, 0.05 + tilt * 0.0008, -0.013]
            self.add([limb("head", inner, (inner + outer) / 2 + [0, 0.007, 0.004], 0.0085 * brow_weight, 0.009 * brow_weight), limb("head", (inner + outer) / 2 + [0, 0.007, 0.004], outer, 0.009 * brow_weight, 0.004)], brow, detail=0.0045, melt=0.006, outlined=False)

    def mouth(self, smile=0.006):
        c = self.skull + [0, -0.083, 0.1335]
        points = [c + [x, smile * (abs(x) / 0.034) ** 2 + (0.003 if x > 0.01 else 0), -abs(x) * 0.22] for x in (-0.034, -0.012, 0.012, 0.034)]
        self.add([limb("head", a, b, 0.0036, 0.0036) for a, b in zip(points, points[1:])], "ink", detail=0.0028, melt=0.002, outlined=False)

    # --- Limbs ---

    def hands(self, paint, thick=1.0, cuff=None):
        for side, _ in SIDES:
            at = lambda name: self.at[f"{name}_{side}"]
            knuckles = [at(f"{f}_01") for f in ("index", "middle", "ring", "pinky")]
            lumps = [limb(f"hand_{side}", at("hand") * 0.75 + k * 0.25, k, 0.021 * thick, 0.0185 * thick) for k in knuckles]
            for finger in ("index", "middle", "ring", "pinky"):
                r = (0.0165 if finger != "pinky" else 0.0145) * thick
                one, two, three = at(f"{finger}_01"), at(f"{finger}_02"), at(f"{finger}_03")
                lumps += [limb(f"{finger}_01_{side}", one, two, r, r * 0.95), limb(f"{finger}_02_{side}", two, three, r * 0.95, r * 0.9),
                          limb(f"{finger}_03_{side}", three, three + (three - two) * 0.8, r * 0.9, r * 0.8)]
            t1, t2, t3 = at("thumb_01"), at("thumb_02"), at("thumb_03")
            lumps += [limb(f"thumb_01_{side}", t1, t2, 0.022 * thick, 0.019 * thick), limb(f"thumb_02_{side}", t2, t3, 0.019 * thick, 0.017 * thick),
                      limb(f"thumb_03_{side}", t3, t3 + (t3 - t2) * 0.7, 0.017 * thick, 0.014 * thick)]
            self.add(lumps, paint, melt=0.007, detail=0.0065, keep=0.3)
            if cuff:
                wrist, back = at("hand"), at("lowerarm")
                self.add([limb(f"lowerarm_{side}", wrist * 0.98 + back * 0.02, wrist * 0.7 + back * 0.3, 0.043 * thick, 0.052 * thick)], cuff, detail=0.01)

    def arms(self, paint, thick=1.0, start=0.0, end=2.0, puff=0.0, sides="lr", hem=None):
        """A sleeve or bare arm. 0 is the shoulder, 1 the elbow, 2 the wrist. puff widens its end."""
        for side in sides:
            shoulder, elbow, wrist = self.at[f"upperarm_{side}"], self.at[f"lowerarm_{side}"], self.at[f"hand_{side}"]
            point = lambda t: shoulder + (elbow - shoulder) * t if t <= 1 else elbow + (wrist - elbow) * (t - 1)
            width = lambda t: thick * float(np.interp(t, [0, 0.35, 0.95, 1.25, 2.0], [0.064, 0.062, 0.047, 0.05, 0.036])) + puff * (t - start) / max(end - start, 0.01)
            stops = [start] + [t for t in (0.35, 1.0, 1.25) if start < t < end] + [end]
            lumps = [limb(f"upperarm_{side}" if a < 1 else f"lowerarm_{side}", point(a), point(b), width(a), width(b)) for a, b in zip(stops, stops[1:])]
            out = (wrist - shoulder) / np.linalg.norm(wrist - shoulder)
            self.add(lumps, paint, melt=0.012, cuts=[plane(point(end), out)] + ([plane(point(start), -out)] if start > 0.2 else []))
            if hem:
                bone = f"upperarm_{side}" if end < 1 else f"lowerarm_{side}"
                self.add([limb(bone, point(end) - out * 0.012, point(end) + out * 0.006, width(end) + 0.006, width(end) + 0.006)], hem, detail=0.008, cuts=[plane(point(end) + out * 0.014, out), plane(point(end) - out * 0.02, -out)])

    def legs(self, paint, thick=1.0, start=0.0, end=2.0, puff=0.0, hips=True, sides="lr"):
        """Trousers or bare legs. 0 is the hip, 1 the knee, 2 the ankle."""
        for side in sides:
            hip, knee, ankle = self.at[f"thigh_{side}"], self.at[f"calf_{side}"], self.at[f"foot_{side}"]
            point = lambda t: hip + (knee - hip) * t if t <= 1 else knee + (ankle - knee) * (t - 1)
            width = lambda t: thick * float(np.interp(t, [0, 0.3, 1.0, 1.35, 2.0], [0.098, 0.092, 0.064, 0.066, 0.045])) + puff * max(t - 0.6, 0)
            stops = [start] + [t for t in (0.3, 1.0, 1.35) if start < t < end] + [end]
            lumps = [limb(f"thigh_{side}" if a < 1 else f"calf_{side}", point(a), point(b), width(a), width(b)) for a, b in zip(stops, stops[1:])]
            if hips:   # each leg has its own copy of the hips, so that wide trousers don't grow together
                lumps.append(ball("pelvis", self.at["pelvis"] + [0, 0.02, 0], [0.142 * thick, 0.1, 0.108 * thick]))
            self.add(lumps, paint, melt=0.018, cuts=[plane(point(end), [0, -1, 0])] + ([plane(point(start), [0, 1, 0])] if start > 0 else []))

    def boots(self, paint, sole, thick=1.0, top=1.45, trim=None):
        for side, s in SIDES:
            knee, ankle, toe = self.at[f"calf_{side}"], self.at[f"foot_{side}"], self.at[f"ball_{side}"]
            shin = knee + (ankle - knee) * (top - 1)
            r = 0.058 * thick
            foot, tip = np.array([ankle[0], 0.062, ankle[2]]), np.array([toe[0] + s * 0.004, 0.056, toe[2]])
            self.add([limb(f"calf_{side}", shin, ankle + [0, 0.03, 0], r * 1.32, r), limb(f"foot_{side}", ankle + [0, 0.01, 0], foot + [0, 0, -0.015], r, r * 1.02),
                      limb(f"foot_{side}", foot, tip, r * 0.98, r * 0.93), limb(f"ball_{side}", tip, tip + [0, -0.006, 0.055], r * 0.95, r * 0.8)],
                     paint, melt=0.03, cuts=[plane([0, 0.02, 0], [0, -1, 0]), plane(shin, [0, 1, 0])])
            middle = (foot + tip) / 2
            self.add([block(f"foot_{side}", [foot[0], 0.018, middle[2] - 0.03], [r * 0.95, 0.019, 0.115], round=0.016), block(f"ball_{side}", [tip[0], 0.018, tip[2] + 0.035], [r * 0.98, 0.019, 0.075], round=0.016)], sole, melt=0.012, detail=0.009, keep=0.5)
            if trim:
                self.add([limb(f"calf_{side}", shin + [0, 0.004, 0], shin - [0, 0.018, 0], r * 1.42, r * 1.42)], trim, detail=0.009, cuts=[plane(shin + [0, 0.014, 0], [0, 1, 0]), plane(shin - [0, 0.03, 0], [0, -1, 0])])

    def torso(self, paint, chest=1.0, waist=1.0, low=0.0, high=1.0, grow=0.0, cuts=(), bust=0.0, shoulders=True, depth=1.0):
        """Everything between hips and neck. low and high trim it: 0 is the hips, 1 the neck."""
        pelvis, ribs, neck = self.at["pelvis"], self.at["spine_03"], self.at["neck_01"]
        lumps = [ball("pelvis", pelvis + [0, 0.045, 0], [0.128 * waist, 0.1, 0.1 * waist]), ball("spine_01", self.at["spine_02"] + [0, 0, 0.01], [0.112 * waist, 0.12, 0.09 * waist * depth]),
                 ball("spine_03", ribs + [0, 0.045, 0.008], [0.15 * chest, 0.15, 0.108 * chest * depth])]
        if bust:
            lumps += [ball("spine_03", ribs + [s * 0.058, 0.02, 0.075], [0.058 * bust, 0.056 * bust, 0.05 * bust]) for _, s in SIDES]
        if shoulders:
            lumps += [limb(f"clavicle_{side}", neck + [s * 0.04, -0.035, -0.01], self.at[f"upperarm_{side}"] + [0, 0.004, 0], 0.052 * chest, 0.062 * chest) for side, s in SIDES]
        base, top = pelvis[1] - 0.05, neck[1] + 0.02
        trims = [plane([0, base + (top - base) * low, 0], [0, -1, 0])] if low > 0 else []
        if high < 1:
            trims.append(plane([0, base + (top - base) * high, 0], [0, 1, 0]))
        self.add(lumps, paint, melt=0.045, grow=grow, cuts=[*trims, *cuts])

    def belt(self, paint, buckle, width=0.132, depth=0.106, height=0.062):
        c = self.at["pelvis"] + [0, height, 0]
        self.add([ball("pelvis", c, [width, 0.09, depth])], paint, detail=0.009, cuts=[plane(c + [0, 0.02, 0], [0, 1, 0]), plane(c - [0, 0.02, 0], [0, -1, 0])])
        self.add([block("pelvis", c + [0, 0, depth], [0.03, 0.022, 0.012], round=0.008)], buckle, detail=0.006)
