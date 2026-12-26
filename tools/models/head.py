"""Sculpts a head with real bone structure: brow, cheekbones, nose, lips, a jaw and eyes set into their sockets."""
import numpy as np

from clay import ball, block, limb, plane

SIDES = (-1.0, 1.0)


class Head:
    """All sizes are for a head of 25 cm. scale makes the whole head larger, jaw makes its lower half wider."""

    def __init__(self, sculptor, scale=1.1, jaw=1.0):
        self.sculptor, self.scale, self.jaw = sculptor, scale, jaw
        self.center = sculptor.skull

    def at(self, x, y, z):
        return self.center + np.array([x, y, z]) * self.scale

    def add(self, lumps, paint, **options):
        self.sculptor.add(lumps, paint, **{"detail": 0.006 * self.scale, "melt": 0.02, "sharp": 40, "keep": 0.2, **options})

    def ball(self, x, y, z, *radii, turn=(0, 0, 0)):
        return ball("head", self.at(x, y, z), np.array(radii) * self.scale, turn)

    def limb(self, a, b, ra, rb, flat=1.0):
        return limb("head", self.at(*a), self.at(*b), ra * self.scale, rb * self.scale, flat)

    def block(self, x, y, z, *half, turn=(0, 0, 0), round=0.006, taper=0.0):
        return block("head", self.at(x, y, z), np.array(half) * self.scale, turn, round * self.scale, taper)

    def plane(self, x, y, z, *normal):
        return plane(self.at(x, y, z), normal)

    def face(self, skin, brow_drop=0.0, brow=1.0, nose=1.0, gaunt=1.0):
        """brow_drop lowers the inner end of the brow for a harder stare. gaunt hollows the cheeks."""
        j = self.jaw
        lumps = [self.ball(0, 0.04, -0.012, 0.082, 0.088, 0.1), self.block(0, -0.056, 0.028, 0.063 * j, 0.052, 0.058, turn=(8, 0, 0), round=0.03, taper=-0.0),
                 self.block(0, -0.108, 0.066, 0.03 * j, 0.019, 0.024, round=0.014), self.block(0, 0.0, 0.055, 0.058, 0.05, 0.036, round=0.025),
                 self.ball(0, -0.066, 0.074, 0.032, 0.026, 0.026)]
        for s in SIDES:
            lumps += [self.limb((s * 0.008, 0.021 - brow_drop, 0.094), (s * 0.05, 0.03, 0.078), 0.0125 * brow, 0.012 * brow), self.limb((s * 0.05, 0.03, 0.078), (s * 0.072, 0.012, 0.05), 0.012 * brow, 0.012),
                      self.limb((s * 0.046, -0.03, 0.076), (s * 0.074, -0.018, 0.035), 0.0165, 0.013), self.ball(s * 0.0125 * nose, -0.04, 0.095, 0.0095 * nose, 0.008, 0.0105)]
        lumps += [self.limb((0, 0.014, 0.093), (0, -0.034, 0.113), 0.0085 * nose, 0.0115 * nose), self.ball(0, -0.036, 0.108, 0.013 * nose, 0.0105, 0.0125)]
        cuts = [self.ball(s * 0.0345, 0.001, 0.105, 0.0235, 0.0145, 0.027, turn=(0, 0, s * 8)) for s in SIDES]
        cuts += [self.ball(s * 0.082 * j, -0.062, 0.088, 0.03 * gaunt, 0.03, 0.034) for s in SIDES]   # hollow cheeks
        cuts += [self.plane(s * 0.074 * j, -0.07, 0.03, s, -0.25, 0.12) for s in SIDES] + [self.plane(s * 0.076, 0.04, 0.04, s, 0.1, 0.35) for s in SIDES]   # flat jaw and temples
        self.add(lumps, skin, melt=0.017 * self.scale, cuts=cuts, keep=0.2, detail=0.005 * self.scale)
        self.add([self.limb((s * 0.081, 0.018, -0.012), (s * 0.075, -0.026, 0.002), 0.014, 0.009, 1.5) for s in SIDES], skin, melt=0.004, cuts=[self.ball(s * 0.098, -0.002, 0.004, 0.012, 0.018, 0.011) for s in SIDES])
        neck, base = self.sculptor.at["neck_01"], self.sculptor.at["head"]
        thick = 0.052 * (0.5 + j * 0.5) * self.scale
        self.sculptor.add([limb("neck_01", neck - [0, 0.05, 0.01], base + [0, 0.05, -0.012], thick * 1.15, thick)]
                          + [limb("neck_01", neck + [s * 0.02, -0.035, 0.045], base + [s * 0.055, 0.045, -0.01], thick * 0.3, thick * 0.34) for s in SIDES], skin, melt=0.012, detail=0.008)

    def eyes(self, iris, lid, tilt=6.0):
        """Eyeballs under heavy lids. tilt raises the outer corners."""
        for s in SIDES:
            self.add([self.ball(s * 0.0345, 0.0, 0.0705, 0.0225, 0.0205, 0.0225)], "eye_white", detail=0.0045, keep=0.2)
            self.add([self.ball(s * 0.0328, -0.0015, 0.0905, 0.0092, 0.0095, 0.0048)], iris, detail=0.0025, keep=0.2)
            self.add([self.ball(s * 0.0326, -0.0015, 0.0943, 0.0046, 0.005, 0.0022)], "eye_dark", detail=0.0018, keep=0.5)
            slant = np.radians(tilt) * s
            self.add([self.ball(s * 0.0345, 0.0, 0.0705, 0.0247, 0.0225, 0.0255)], lid, detail=0.0045, keep=0.2, cuts=[self.plane(s * 0.0345, 0.0062, 0.07, np.sin(slant), -np.cos(slant), 0)])
            self.add([self.ball(s * 0.0345, 0.0, 0.0705, 0.0253, 0.0229, 0.0262)], "eye_dark", detail=0.0035, keep=0.2,
                     cuts=[self.plane(s * 0.0345, 0.0056, 0.07, np.sin(slant), -np.cos(slant), 0), self.plane(s * 0.0345, 0.0088, 0.07, -np.sin(slant), np.cos(slant), 0)])

    def brows(self, paint, drop=0.0, weight=1.0):
        """drop lowers the inner ends."""
        self.add([lump for s in SIDES for lump in (self.limb((s * 0.012, 0.0265 - drop, 0.1035), (s * 0.044, 0.0375, 0.0925), 0.0062 * weight, 0.0066 * weight, 0.8), self.limb((s * 0.044, 0.0375, 0.0925), (s * 0.066, 0.027, 0.07), 0.0058 * weight, 0.0025, 0.8))],
                 paint, detail=0.0035, melt=0.004, keep=0.2)

    def mouth(self, lips, width=1.0, corner=0.0):
        """corner raises (or lowers) one side of the mouth."""
        spots = [(x * width, -0.0675 + (corner if x > 0.01 else 0) - abs(x) * 0.06, 0.1005 - (abs(x) / 0.03) ** 2 * 0.0125) for x in (-0.027, -0.01, 0.01, 0.027)]
        self.add([self.limb(a, b, 0.0024, 0.0024) for a, b in zip(spots, spots[1:])], "eye_dark", detail=0.0024, melt=0.001, keep=0.2)
        self.add([self.ball(0, -0.0755, 0.0945, 0.0185 * width, 0.0062, 0.0082), self.ball(-0.007, -0.0615, 0.0965, 0.0125 * width, 0.0042, 0.0068), self.ball(0.007, -0.0615, 0.0965, 0.0125 * width, 0.0042, 0.0068)], lips, detail=0.003, melt=0.003, keep=0.35)
