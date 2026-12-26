"""Body parts that several fighters share: arms, hands, trousers, boots and torso. Heads are in head.py."""
import numpy as np

from clay import ball, block, cloth, limb, pebble, plane, sculpt, tube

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
        """The middle of a robot's head."""
        return self.at["head"] + [0, 0.135, 0.02]

    def neck(self, skin, width=1.0):
        low, high, r = self.at["neck_01"], self.at["head"], 0.056 * width
        self.add([limb("neck_01", low - [0, 0.05, 0.005], high + [0, 0.06, 0.0], r * 1.2, r)], skin, detail=0.01)

    # --- Arms ---

    def hands(self, paint, thick=1.0):
        for side, _ in SIDES:
            at = lambda name: self.at[f"{name}_{side}"]
            fingers = ("index", "middle", "ring", "pinky")
            lumps = [limb(f"hand_{side}", at("hand") * 0.8 + at(f"{f}_01") * 0.2, at(f"{f}_01"), 0.0225 * thick, 0.0185 * thick) for f in fingers]
            for finger in fingers:
                r = (0.0158 if finger != "pinky" else 0.014) * thick
                one, two, three = at(f"{finger}_01"), at(f"{finger}_02"), at(f"{finger}_03")
                lumps += [limb(f"{finger}_01_{side}", one, two, r, r * 0.95), limb(f"{finger}_02_{side}", two, three, r * 0.95, r * 0.9),
                          limb(f"{finger}_03_{side}", three, three + (three - two) * 0.8, r * 0.9, r * 0.8)]
            t1, t2, t3 = at("thumb_01"), at("thumb_02"), at("thumb_03")
            lumps += [limb(f"thumb_01_{side}", t1, t2, 0.022 * thick, 0.018 * thick), limb(f"thumb_02_{side}", t2, t3, 0.018 * thick, 0.0165 * thick),
                      limb(f"thumb_03_{side}", t3, t3 + (t3 - t2) * 0.7, 0.0165 * thick, 0.0135 * thick)]
            self.add(lumps, paint, melt=0.007, detail=0.0065, keep=0.22)

    def along_arm(self, side):
        """A function from 0 (shoulder) over 1 (elbow) to 2 (wrist) to a place."""
        shoulder, elbow, wrist = self.at[f"upperarm_{side}"], self.at[f"lowerarm_{side}"], self.at[f"hand_{side}"]
        return lambda t: shoulder + (elbow - shoulder) * t if t <= 1 else elbow + (wrist - elbow) * (t - 1)

    def bare_arms(self, paint, thick=1.0):
        """Shoulder, biceps, triceps and forearm, flowing into each other."""
        for side, s in SIDES:
            point, upper, lower = self.along_arm(side), f"upperarm_{side}", f"lowerarm_{side}"
            self.add([limb(upper, point(0), point(1), 0.043 * thick, 0.036 * thick), ball(upper, point(0.12) + [0, 0.012 * thick, 0], [0.11, 0.07 * thick, 0.072 * thick], (0, 0, -s * 10)),
                      ball(upper, point(0.55) + [0, 0, 0.014 * thick], [0.1, 0.041 * thick, 0.04 * thick]), ball(upper, point(0.5) - [0, 0.002, 0.016 * thick], [0.11, 0.041 * thick, 0.038 * thick]),
                      limb(lower, point(1), point(2), 0.037 * thick, 0.027 * thick), ball(lower, point(1.27), [0.11, 0.042 * thick, 0.043 * thick])], paint, melt=0.028 * thick, detail=0.01, keep=0.12)

    def sleeves(self, paint, thick=1.0, end=2.0, puff=0.0, hem=None):
        """0 is the shoulder, 1 the elbow, 2 the wrist. puff widens its end."""
        for side, _ in SIDES:
            point = self.along_arm(side)
            width = lambda t: thick * float(np.interp(t, [0, 0.35, 0.95, 1.25, 2.0], [0.064, 0.061, 0.048, 0.052, 0.038])) + puff * t / end
            stops = [0.0] + [t for t in (0.35, 1.0, 1.25) if t < end] + [end]
            bone = lambda t: f"upperarm_{side}" if t < 1 else f"lowerarm_{side}"
            out = (point(2) - point(0)) / np.linalg.norm(point(2) - point(0))
            self.add([limb(bone(a), point(a), point(b), width(a), width(b)) for a, b in zip(stops, stops[1:])], paint, melt=0.025, cuts=[plane(point(end), out)])
            if hem:
                self.band(bone(end - 0.01), point(end) - out * 0.022, point(end) + out * 0.01, width(end) + 0.006, hem)

    def band(self, bone, a, b, radius, paint, end_radius=None, flat=1.0):
        """A cuff, strap or rim around a limb."""
        self.add([tube(bone, a, b, radius, end_radius or radius, 0.009, flat)], paint, detail=0.009, keep=0.12)

    # --- Legs ---

    def trousers(self, paint, thick=1.0, end=2.0, puff=0.0):
        """0 is the hip, 1 the knee, 2 the ankle. Each leg has its own copy of the hips, so that wide trousers don't grow together."""
        for side, _ in SIDES:
            hip, knee, ankle = self.at[f"thigh_{side}"], self.at[f"calf_{side}"], self.at[f"foot_{side}"]
            point = lambda t: hip + (knee - hip) * t if t <= 1 else knee + (ankle - knee) * (t - 1)
            width = lambda t: thick * float(np.interp(t, [0, 0.3, 1.0, 1.35, 2.0], [0.092, 0.089, 0.062, 0.064, 0.045])) + puff * max(t - 0.6, 0)
            stops = [0.0] + [t for t in (0.3, 1.0, 1.35) if t < end] + [end]
            lumps = [limb(f"thigh_{side}" if a < 1 else f"calf_{side}", point(a), point(b), width(a), width(b)) for a, b in zip(stops, stops[1:])]
            lumps.append(ball("pelvis", self.at["pelvis"] + [0, 0.03, 0.012], [0.135 * thick, 0.1, 0.103 * thick]))
            self.add(lumps, paint, melt=0.035, cuts=[plane(point(end), [0, -1, 0])])

    def knee_pads(self, paint, thick=1.0, out=0.0):
        """out moves them forward, over wide trousers."""
        for side, _ in SIDES:
            knee = self.at[f"calf_{side}"]
            self.add([pebble(f"calf_{side}", knee + [0, 0.004, 0.044 * thick + out], [0.052 * thick, 0.068, 0.034 + out * 0.6], (-4, 0, 0))], paint, detail=0.009)

    def boots(self, paint, sole, thick=1.0, top=1.45, trim=None, toe_cap=None):
        for side, s in SIDES:
            knee, ankle, toe = self.at[f"calf_{side}"], self.at[f"foot_{side}"], self.at[f"ball_{side}"]
            shin = knee + (ankle - knee) * (top - 1)
            r = 0.06 * thick
            calf, foot, front = f"calf_{side}", f"foot_{side}", f"ball_{side}"
            heel, tip = np.array([ankle[0], 0.066, ankle[2] - 0.004]), np.array([toe[0] + s * 0.004, 0.058, toe[2] + 0.02])
            self.add([limb(calf, shin, ankle + [0, 0.03, 0.002], r * 1.3, r), limb(foot, ankle + [0, 0.01, 0], heel, r, r), limb(foot, heel, tip, r * 0.98, r * 0.92), limb(front, tip, tip + [0, -0.008, 0.035], r * 0.93, r * 0.78)],
                     paint, melt=0.035, cuts=[plane([0, 0.024, 0], [0, -1, 0]), plane(shin, [0, 1, 0])])
            self.add([block(foot, [ankle[0], 0.02, ankle[2] + 0.03], [r * 1.0, 0.021, 0.1], round=0.02), block(front, [toe[0] + s * 0.004, 0.02, toe[2] + 0.022], [r * 1.02, 0.021, 0.08], round=0.02)], sole, melt=0.02, detail=0.009)
            if toe_cap:
                self.add([limb(front, tip + [0, 0.002, 0.004], tip + [0, -0.006, 0.037], r * 1.09, r * 0.95)], toe_cap, detail=0.009, cuts=[plane([0, 0.03, 0], [0, -1, 0]), plane(tip + [0, 0, 0.012], [0, 0.35, -1])])
            if trim:
                self.band(calf, shin - [0, 0.026, 0], shin + [0, 0.008, 0], r * 1.42, trim)

    # --- Body ---

    def torso(self, paint, chest=1.0, waist=1.0, low=0.0, high=1.0, grow=0.0, cuts=(), bust=0.0, shoulders=True, depth=1.0):
        """A wedge: wide, flat-fronted ribs over a narrow waist. low and high trim it: 0 is the hips, 1 the neck."""
        pelvis, ribs, neck = self.at["pelvis"], self.at["spine_03"], self.at["neck_01"]
        lumps = [ball("pelvis", pelvis + [0, 0.045, 0.012], [0.128 * waist, 0.1, 0.1 * waist]), ball("spine_01", self.at["spine_02"] + [0, 0, 0.006], [0.112 * waist, 0.14, 0.09 * waist * depth])]
        if bust:
            lumps += [pebble("spine_03", ribs + [0, 0.045, 0.0], [0.15 * chest, 0.14, 0.1 * chest * depth], square=2.5), ball("spine_03", ribs + [0, 0.015, 0.05], [0.115 * bust, 0.06 * bust, 0.066 * bust])]
        else:
            lumps.append(block("spine_03", ribs + [0, 0.05, 0.004], [0.158 * chest, 0.13, 0.098 * chest * depth], round=0.07 * chest, taper=-0.2))
        if shoulders:
            lumps += [limb(f"clavicle_{side}", neck + [s * 0.03, 0.012, 0.0], self.at[f"upperarm_{side}"] + [-s * 0.005, 0.01, 0], 0.045 * chest, 0.06 * chest) for side, s in SIDES]
        base, top = pelvis[1] - 0.05, neck[1] + 0.02
        trims = [plane([0, base + (top - base) * low, 0], [0, -1, 0])] if low > 0 else []
        if high < 1:
            trims.append(plane([0, base + (top - base) * high, 0], [0, 1, 0]))
        self.add(lumps, paint, melt=0.045, grow=grow, cuts=[*trims, *cuts])

    def cape(self, paint, lining, top_width, bottom_width, length, back=0.13, flare=0.2, wrap=0.07):
        """Hangs from the shoulders and stands away from the legs, so that running doesn't push them through it."""
        neck = self.at["neck_01"]
        bones = ["spine_03", "spine_02", "spine_01", "pelvis"]
        place = lambda t: neck + [0, 0.0 - length * t, -back - flare * t ** 1.6]
        wide = lambda t: top_width + (bottom_width - top_width) * t
        for colour, shift, slim in ((paint, 0.0, 1.0), (lining, 0.012, 0.96)):
            pieces = [cloth(bone, place(i / 4) + [0, 0, shift], place((i + 1) / 4) - [0, 0.006 if i < 3 else 0, -shift], wide(i / 4) * slim, wide((i + 1) / 4) * slim, 0.009, wrap) for i, bone in enumerate(bones)]
            self.add(pieces, colour, melt=0.01, detail=0.013, keep=0.14)

    def belt(self, paint, buckle, width=0.132, depth=0.106, height=0.062):
        c = self.at["pelvis"] + [0, height, 0.012]
        self.band("pelvis", c - [0, 0.022, 0], c + [0, 0.022, 0], width, paint, flat=depth / width)
        self.add([block("pelvis", c + [0, 0, depth], [0.032, 0.025, 0.012], round=0.01)], buckle, detail=0.007)

    def pouch(self, bone, spot, half, paint, turn=(0, 0, 0)):
        self.add([block(bone, spot, half, turn, round=0.014)], paint, detail=0.009)
