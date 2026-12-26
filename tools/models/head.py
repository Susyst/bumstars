"""Sculpts a smooth stylised head: a clear jaw, cheekbones and nose, with eyes, brows and lips laid on the skin."""
import numpy as np

from clay import ball, block, drawing, limb, plane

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
        self.center = sculptor.skull
        self.lumps, self.features, self.hollows = [], [], []

    def at(self, x, y, z):
        return self.center + np.array([x, y, z]) * self.scale

    def add(self, lumps, paint, **options):
        self.sculptor.add(lumps, paint, **{"detail": 0.0065 * self.scale, "melt": 0.02, **options})

    def ball(self, x, y, z, *radii, turn=(0, 0, 0)):
        return ball("head", self.at(x, y, z), np.array(radii) * self.scale, turn)

    def limb(self, a, b, ra, rb, flat=1.0):
        return limb("head", self.at(*a), self.at(*b), ra * self.scale, rb * self.scale, flat)

    def block(self, x, y, z, *half, turn=(0, 0, 0), round=0.012, taper=0.0):
        return block("head", self.at(x, y, z), np.array(half) * self.scale, turn, round * self.scale, taper)

    def plane(self, x, y, z, *normal):
        return plane(self.at(x, y, z), normal)

    # --- Skin ---

    def face(self, skin, jaw=1.0, chin=1.0, brow=1.0, nose=1.0, neck=1.0):
        """jaw, chin, brow and nose make those parts stronger or finer."""
        self.lumps = [self.ball(0, 0.036, -0.014, 0.079, 0.09, 0.1), self.ball(0, 0.0, 0.026, 0.069, 0.072, 0.066),
                      self.block(0, -0.058, 0.024, 0.056 * jaw, 0.036, 0.05, turn=(12, 0, 0), round=0.026, taper=0.12), self.block(0, -0.097, 0.058, 0.0245 * chin, 0.0165, 0.02, turn=(12, 0, 0), round=0.015)]
        for s in SIDES:
            self.lumps += [self.limb((s * 0.054 * jaw, -0.058, -0.004), (s * 0.02 * chin, -0.099, 0.058), 0.0125 * jaw, 0.012), self.ball(s * 0.047, -0.021, 0.056, 0.021, 0.0125, 0.02, turn=(0, 0, s * 18))]
        self.lumps.append(self.limb((-0.032, 0.029, 0.07), (0.032, 0.029, 0.07), 0.0115 * brow, 0.0115 * brow))
        self.features = [self.limb((0, 0.012, 0.086), (0, -0.029, 0.1015), 0.0052 * nose, 0.0078 * nose), self.ball(0, -0.0325, 0.1, 0.0108 * nose, 0.0085, 0.0105)]
        self.features += [self.ball(s * 0.0095 * nose, -0.0345, 0.0935, 0.0068 * nose, 0.0062, 0.0085) for s in SIDES]
        self.features += [self.ball(0, -0.0665, 0.0825, 0.019, 0.0098, 0.0095)]
        self.hollows = [self.ball(s * 0.034, 0.003, 0.104, 0.019, 0.0125, 0.0185) for s in SIDES]
        self.add(self.lumps, skin, melt=0.03 * self.scale, features=self.features, feature_melt=0.013 * self.scale, cuts=self.hollows, cut_melt=0.018 * self.scale, detail=0.0052 * self.scale, keep=0.16)
        self.add([self.ball(s * 0.079, -0.003, -0.008, 0.0085, 0.0265, 0.0165, turn=(-8, s * 22, s * 6)) for s in SIDES], skin, melt=0.004, cuts=[self.ball(s * 0.0895, 0.0, -0.002, 0.0065, 0.016, 0.0085, turn=(-8, s * 22, 0)) for s in SIDES], keep=0.2)
        low, high = self.sculptor.at["neck_01"], self.sculptor.at["head"]
        r = 0.05 * neck * self.scale
        self.sculptor.add([limb("neck_01", low - [0, 0.05, 0.005], high + [0, 0.05, -0.004], r * 1.16, r)], skin, detail=0.01)

    def layer(self, paint, height, cuts):
        """A second skin that follows the face, such as a beard or cropped hair. cuts take away the parts it doesn't cover."""
        self.add(self.lumps, paint, melt=0.03 * self.scale, features=self.features, feature_melt=0.013 * self.scale, grow=height * self.scale, cuts=cuts, detail=0.0065 * self.scale, keep=0.14)

    # --- Drawn on the skin ---

    def _patch(self, outline, paint, height, inside=(), detail=0.0021):
        """Lays a thin sheet of paint on the face. outline is in the head's own metres, higher patches cover lower ones."""
        sheet = lambda points: drawing("head", np.asarray(points) * self.scale + self.center[:2], self.center[2] + 0.04 * self.scale, self.center[2] + 0.13 * self.scale)
        self.add(self.lumps, paint, melt=0.03 * self.scale, features=self.features, feature_melt=0.013 * self.scale, cuts=self.hollows, cut_melt=0.018 * self.scale,
                 grow=height * self.scale, within=[sheet(outline), *(sheet(other) for other in inside)], detail=detail * self.scale, keep=0.16)

    def eyes(self, iris, size=1.0, tilt=0.0025, lashes=1.0, squint=0.0):
        """tilt raises the outer corners, squint lowers the upper lid, lashes makes the dark upper line thicker."""
        for s in SIDES:
            cx, cy = s * 0.0335, -0.001
            place = lambda points: [(cx + s * x * size, cy + y * size) for x, y in points]
            top = 0.0098 - squint
            eye = curve(place([(-0.0165, -0.0025), (-0.007, top * 0.9), (0.006, top + tilt * 0.4), (0.0168, 0.002 + tilt), (0.0075, -0.0075), (-0.007, -0.008)]))
            self._patch(eye, "eye_white", 0.0008)
            look = lambda r, x=0.0, y=0.0: [(cx - s * 0.0012 + (x + r * np.cos(a)) * size, cy + (y + 0.0002 + r * 1.08 * np.sin(a)) * size) for a in np.linspace(0, 2 * np.pi, 20, endpoint=False)]
            self._patch(look(0.0085), iris, 0.0016, [eye], 0.0017)
            self._patch(look(0.0043), "eye_dark", 0.0024, [eye], 0.0014)
            self._patch(look(0.0021, 0.003, 0.0038), "eye_white", 0.0032, [eye], 0.0011)
            t = 0.0026 * lashes
            line = curve(place([(-0.0178, -0.0025), (-0.007, top * 0.9 + t * 0.8), (0.007, top + tilt * 0.4 + t), (0.0205, 0.0035 + tilt + t * 0.8), (0.0165, 0.0012 + tilt), (0.006, top + tilt * 0.4 - 0.0008), (-0.007, top * 0.9 - 0.0008)]))
            self._patch(line, "eye_dark", 0.0034, detail=0.0016)

    def brows(self, paint, weight=1.0, frown=0.0, arch=0.003):
        """frown lowers the inner ends."""
        for s in SIDES:
            y, w = 0.0195, 0.0036 * weight
            self._patch(curve([(s * x, y + dy) for x, dy in [(0.0125, -frown - w), (0.03, arch - w * 0.9), (0.053, 0.0005), (0.032, arch + w), (0.0125, -frown + w)]]), paint, 0.0024, detail=0.0018)

    def mouth(self, lips, width=1.0, full=1.0, smile=0.001):
        half = 0.0205 * width
        shape = curve([(-half, -0.066 + smile), (-0.006, -0.0608 - 0.001 / full), (0, -0.0622), (0.006, -0.0608 - 0.001 / full), (half, -0.066 + smile), (0.0085, -0.0705 - 0.0028 * full), (-0.0085, -0.0705 - 0.0028 * full)])
        self._patch(shape, lips, 0.0008)
        self._patch(curve([(-half * 1.04, -0.0655 + smile), (-0.008, -0.0655), (0.008, -0.0655), (half * 1.04, -0.0655 + smile), (0.008, -0.0673), (-0.008, -0.0673)]), "eye_dark", 0.0016, detail=0.0015)
