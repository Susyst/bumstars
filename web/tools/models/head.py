"""Sculpts a comic hero's head: a clear jaw, large lively eyes and chunky hair, with eyes, brows and mouth laid on the skin."""
import numpy as np

from clay import ball, block, drawing, limb, lock, plane

SIDES = (-1.0, 1.0)


def curve(points, steps=8):
    """A smooth closed line through a few points."""
    p, t = np.asarray(points, float), np.linspace(0, 1, steps, endpoint=False)[:, None]
    line = []
    for i in range(len(p)):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % len(p)], p[(i + 2) % len(p)]
        line.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(line)


class Head:
    """All sizes are for a head of 24 cm. scale makes the whole head larger."""

    def __init__(self, sculptor, scale=1.15):
        self.sculptor, self.scale = sculptor, scale
        self.center = sculptor.at["head"] + [0, 0.005 + 0.113 * scale, 0.02]   # larger heads grow upwards, away from the shoulders
        self.lumps, self.features, self.hollows = [], [], []

    def at(self, x, y, z):
        return self.center + np.array([x, y, z]) * self.scale

    def add(self, lumps, paint, **options):
        self.sculptor.add(lumps, paint, **{"detail": 0.0065 * self.scale, "melt": 0.02, **options})

    def plate(self, lumps, paint, **options):
        """Hard pieces such as goggles: they melt together only a little."""
        self.sculptor.add(lumps, paint, **{"melt": 0.008, "detail": 0.009, **options})

    def ball(self, x, y, z, *radii, turn=(0, 0, 0)):
        return ball("head", self.at(x, y, z), np.array(radii) * self.scale, turn)

    def limb(self, a, b, ra, rb, flat=1.0):
        return limb("head", self.at(*a), self.at(*b), ra * self.scale, rb * self.scale, flat)

    def block(self, x, y, z, *half, turn=(0, 0, 0), round=0.012, taper=0.0):
        return block("head", self.at(x, y, z), np.array(half) * self.scale, turn, round * self.scale, taper)

    def plane(self, x, y, z, *normal):
        return plane(self.at(x, y, z), normal)

    # --- Skin ---

    def shape(self, jaw=1.0, chin=1.0, brow=1.0, nose=1.0):
        """jaw, chin, brow and nose make those parts stronger or finer. Adds nothing by itself: hair only needs to know the shape."""
        self.lumps = [self.ball(0, 0.034, -0.012, 0.083, 0.092, 0.1), self.ball(0, 0.002, 0.026, 0.074, 0.068, 0.067),
                      self.block(0, -0.054, 0.028, 0.05 * jaw, 0.032, 0.048, turn=(12, 0, 0), round=0.022, taper=-0.18), self.block(0, -0.092, 0.066, 0.0205 * chin, 0.0125, 0.0165, turn=(12, 0, 0), round=0.011)]
        for s in SIDES:
            self.lumps += [self.limb((s * 0.053 * jaw, -0.046, 0.0), (s * 0.0165 * chin, -0.094, 0.063), 0.0105 * jaw, 0.0095)]
        self.lumps.append(self.limb((-0.036, 0.034, 0.066), (0.036, 0.034, 0.066), 0.0105 * brow, 0.0105 * brow))
        # The nose is one small wedge: large eyes and a clear jaw carry the face.
        self.features = [self.limb((0, 0.004, 0.084), (0, -0.0305, 0.1025), 0.0035 * nose, 0.0066 * nose)]
        self.hollows = [self.ball(s * 0.038, -0.002, 0.113, 0.03, 0.021, 0.022) for s in SIDES]

    def face(self, skin, **strengths):
        self.shape(**strengths)
        self.add(self.lumps, skin, melt=0.03 * self.scale, features=self.features, feature_melt=0.01 * self.scale, cuts=self.hollows, cut_melt=0.02 * self.scale, detail=0.0052 * self.scale, keep=0.16)
        self.add([self.ball(s * 0.083, -0.006, -0.006, 0.0085, 0.0255, 0.0165, turn=(-8, s * 26, s * 8)) for s in SIDES], skin, melt=0.004, cuts=[self.ball(s * 0.0925, -0.003, 0.0, 0.0065, 0.015, 0.0085, turn=(-8, s * 26, 0)) for s in SIDES], keep=0.2)

    def layer(self, paint, height, cuts):
        """A second skin that follows the face, such as a beard or cropped hair. cuts take away the parts it doesn't cover."""
        self.add(self.lumps, paint, melt=0.03 * self.scale, grow=height * self.scale, cuts=cuts, detail=0.0065 * self.scale, keep=0.14)

    # --- Hair ---

    def lock(self, start, middle, end, width=0.03, thick=0.016):
        """One chunky strand through three places."""
        points = [self.at(*start), self.at(*middle), self.at(*end)]
        outward = points[1] - self.at(0, 0.0, -0.01)
        return lock("head", points, width * self.scale, thick * self.scale, outward)

    def hair(self, paint, locks, melt=0.006):
        for strand in locks:
            self.add([self.lock(*strand)], paint, melt=melt, detail=0.0062 * self.scale, keep=0.16)

    def scalp(self, paint, height=0.009, hairline=0.052, sides=0.01):
        """The hair close to the head, from the hairline to the neck. sides is how far back it starts beside the eyes."""
        face = self.block(0, hairline - 0.13, 0.11, 0.072, 0.13, 0.11 - sides, round=0.03)
        self.layer(paint, height, [face, self.plane(0, -0.045, -0.03, 0, -1, 0.55)])

    # --- Drawn on the skin ---

    def _patch(self, outline, paint, height, inside=(), detail=0.0021):
        """Lays a thin sheet of paint on the face. outline is in the head's own metres, higher patches cover lower ones."""
        sheet = lambda points: drawing("head", np.asarray(points) * self.scale + self.center[:2], self.center[2] + 0.04 * self.scale, self.center[2] + 0.13 * self.scale)
        self.add(self.lumps, paint, melt=0.03 * self.scale, features=self.features, feature_melt=0.01 * self.scale, cuts=self.hollows, cut_melt=0.02 * self.scale,
                 grow=height * self.scale, within=[sheet(outline), *(sheet(other) for other in inside)], detail=detail * self.scale, keep=0.16)

    def eyes(self, iris, glint, size=1.0, tall=1.0, tilt=0.003, lashes=1.0):
        """Large comic eyes. tall opens them, tilt raises the outer corners, glint is the light colour low in the iris."""
        for s in SIDES:
            cx, cy = s * 0.0365, -0.004
            place = lambda points: [(cx + s * x * size, cy + y * size) for x, y in points]
            top, low = 0.0125 * tall, 0.0105 * tall
            eye = curve(place([(-0.0185, -0.003), (-0.0095, top * 0.92), (0.006, top + tilt * 0.4), (0.0195, 0.002 + tilt), (0.0105, -low * 0.9), (-0.0075, -low)]))
            self._patch(eye, "eye_white", 0.0008)
            oval = lambda r, x=0.0, y=0.0, high=1.0: [(cx - s * 0.0015 + (x + r * np.cos(a)) * size, cy + (y + 0.0012 + r * high * np.sin(a)) * size) for a in np.linspace(0, 2 * np.pi, 22, endpoint=False)]
            high = 1.0 + (tall - 1) * 0.8
            self._patch(oval(0.0106, high=high), iris, 0.0015, [eye], 0.0018)
            self._patch(oval(0.0068, 0, -0.0048 * high, 0.7), glint, 0.0021, [eye], 0.0016)
            self._patch(oval(0.0052, 0, 0.0005, high), "eye_dark", 0.0027, [eye], 0.0015)
            self._patch(oval(0.0032, 0.0042, 0.0052 * high), "eye_white", 0.0035, [eye], 0.0012)
            t = 0.004 * lashes
            line = curve(place([(-0.0198, -0.0035), (-0.0098, top * 0.92 + t * 0.7), (0.007, top + tilt * 0.4 + t), (0.0245, 0.004 + tilt + t * 0.9), (0.0192, 0.0005 + tilt), (0.006, top + tilt * 0.4 - 0.001), (-0.0095, top * 0.92 - 0.001)]))
            self._patch(line, "eye_dark", 0.0038, detail=0.0016)

    def brows(self, paint, weight=1.0, frown=0.0, lift=0.0):
        """Bold strokes, thick inside and pointed outside. frown lowers the inner ends, lift moves both up."""
        for s in SIDES:
            y, w = 0.0235 + lift, 0.0042 * weight
            self._patch(curve([(s * x, y + dy) for x, dy in [(0.0125, -frown - w), (0.034, 0.0045 - w * 0.8), (0.0615, 0.001), (0.036, 0.0055 + w), (0.0125, -frown + w)]]), paint, 0.003, detail=0.0018)

    def smirk(self, width=1.0, side=1.0):
        """A closed mouth that pulls up on one side."""
        w = 0.019 * width
        stroke = [(-w * side, -0.0665), (0, -0.0672), (w * side, -0.0595), (w * 1.12 * side, -0.056), (w * 1.02 * side, -0.0625), (0, -0.0702), (-w * side, -0.0685)]
        self._patch(curve(stroke), "mouth", 0.0014, detail=0.0015)

    def grin(self, width=1.0, deep=1.0):
        """An open smile with a row of teeth."""
        w = 0.0235 * width
        shape = lambda grow: curve([(-w - grow, -0.0575 + grow), (0, -0.0625 + grow), (w + grow, -0.0575 + grow), (w * 0.66, -0.0605 - 0.0105 * deep - grow), (0, -0.0625 - 0.0135 * deep - grow), (-w * 0.66, -0.0605 - 0.0105 * deep - grow)])
        self._patch(shape(0.0013), "mouth", 0.0012, detail=0.0016)
        self._patch([(-w, -0.045), (w, -0.045), (w, -0.0625 - 0.0062 * deep), (-w, -0.0625 - 0.0062 * deep)], "eye_white", 0.002, [shape(-0.0002)], 0.0016)
