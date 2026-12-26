"""Hard-surface building blocks for weapons and props: boxes, rods and cut-out plates, all with softened edges."""
import numpy as np
from scipy.spatial.transform import Rotation

from glb import GlbWriter
from paints import painted

FACE, EDGE = 0.5, 0.68   # how exposed the middle of a face and its softened edge are
ROUND_CORNER = np.cos(np.radians(40))   # corners flatter than this count as part of a curve


class Model:
    """Collects painted shapes and saves them as one mesh."""

    def __init__(self):
        self.pieces = []

    def save(self, path):
        starts = np.cumsum([0] + [len(p[0]) for p in self.pieces])
        writer = GlbWriter()
        writer.mesh(path.stem, np.concatenate([p[0] for p in self.pieces]), np.concatenate([p[1] for p in self.pieces]),
                    np.concatenate([p[2] + start for p, start in zip(self.pieces, starts)]),
                    np.concatenate([painted(p[3], len(p[0])) for p in self.pieces]), np.concatenate([p[4] for p in self.pieces]))
        writer.save(path)
        return f"{path.stem}: {sum(len(p[2]) for p in self.pieces)} triangles"

    def _add(self, points, normals, triangles, paint, at, turn, cavity=0.5):
        """cavity says how open the space around each point is: 0 deep in a hollow, 0.5 on a flat face, 1 on a sharp edge."""
        matrix = Rotation.from_euler("xyz", turn, degrees=True).as_matrix()
        points, normals, triangles = np.asarray(points, float) @ matrix.T + at, np.asarray(normals, float) @ matrix.T, np.asarray(triangles, int)
        self.pieces.append((points, normals, triangles, paint, np.broadcast_to(cavity, len(points))))

    def plate(self, outline, thickness, paint, at=(0, 0, 0), turn=(0, 0, 0), bevel=0.01):
        """A flat shape cut from a sheet. outline lists x, y points anticlockwise, the thickness runs along z."""
        rim, rim_normals = _soften(np.asarray(outline, float), bevel)
        count, half = len(rim), thickness / 2
        inner = rim - rim_normals * bevel
        z = lambda ring, depth: np.column_stack([ring, np.full(count, depth)])
        points = np.concatenate([z(inner, half), z(rim, half - bevel), z(rim, bevel - half), z(inner, -half)])
        side = z(rim_normals, 0)
        normals = np.concatenate([np.tile([0, 0, 1.0], (count, 1)), side, side, np.tile([0, 0, -1.0], (count, 1))])
        triangles = []
        for ring in range(3):
            for i in range(count):
                j = (i + 1) % count
                a, b, c, d = ring * count + i, ring * count + j, (ring + 1) * count + i, (ring + 1) * count + j
                triangles += [(a, c, b), (b, c, d)]
        for a, b, c in _fill(inner):
            triangles += [(a, b, c), (3 * count + a, 3 * count + c, 3 * count + b)]
        self._add(points, normals, triangles, paint, at, turn, np.repeat([FACE, EDGE, EDGE, FACE], count))

    def box(self, size, paint, at=(0, 0, 0), turn=(0, 0, 0), bevel=0.01, taper=0.0):
        """taper narrows it towards its top."""
        x, y, z = np.asarray(size, float) / 2
        t = 1 - taper
        self.plate([(-x, -y), (x, -y), (x * t, y), (-x * t, y)], z * 2, paint, at, turn, min(bevel, x * 0.45, y * 0.45, z * 0.45))

    def lathe(self, profile, paint, at=(0, 0, 0), turn=(0, 0, 0), sides=20):
        """Spins a list of (radius, height) points around the y axis. Bends sharper than a curve get a crisp edge."""
        profile = np.asarray(profile, float)
        steps = np.diff(profile, axis=0)
        flats = np.column_stack([steps[:, 1], -steps[:, 0]]) / np.maximum(np.linalg.norm(steps, axis=1, keepdims=True), 1e-9)
        angles = np.linspace(0, 2 * np.pi, sides, endpoint=False)
        points, normals, triangles = [], [], []
        for i, (r, h) in enumerate(profile):
            around = [flats[k] for k in (i - 1, i) if 0 <= k < len(flats)]
            smooth = np.sum(around, 0)
            smooth = smooth / max(np.linalg.norm(smooth), 1e-9)
            points += [(r * np.cos(a), h, r * np.sin(a)) for a in angles]
            normals += [(smooth[0] * np.cos(a), smooth[1], smooth[0] * np.sin(a)) for a in angles]
        for i in range(len(profile) - 1):
            for k in range(sides):
                a, b = i * sides + k, i * sides + (k + 1) % sides
                triangles += [(a, a + sides, b), (b, a + sides, b + sides)]
        cavity = [EDGE if 0 < i < len(flats) and flats[i - 1] @ flats[i] < ROUND_CORNER else FACE for i in range(len(profile))]
        self._add(points, normals, triangles, paint, at, turn, np.repeat(cavity, sides))

    def rod(self, a, b, radius, paint, end_radius=None, sides=16, bevel=0.01):
        """A cylinder or cone from a to b with softened ends."""
        a, b = np.asarray(a, float), np.asarray(b, float)
        length, end = np.linalg.norm(b - a), radius if end_radius is None else end_radius
        k = min(bevel, radius * 0.4, max(end, 0.004) * 0.4, length * 0.3)
        spin = Rotation.align_vectors([(b - a) / length], [[0, 1, 0]])[0].as_euler("xyz", degrees=True)
        self.lathe([(0, 0), (radius - k, 0), (radius, k), (end, length - k), (max(end - k, 0), length), (0, length)], paint, a, spin, sides)

    def ball(self, radius, paint, at=(0, 0, 0), sides=18, squash=1.0):
        angles = np.linspace(-np.pi / 2, np.pi / 2, sides // 2 + 1)
        self.lathe([(radius * np.cos(a), radius * squash * np.sin(a)) for a in angles], paint, at, sides=sides)

    def merge(self, other, at=(0, 0, 0), turn=(0, 0, 0), scale=1.0):
        for points, normals, triangles, paint, cavity in other.pieces:
            self._add(points * scale, normals, triangles, paint, at, turn, cavity)


def circle(radius, sides=20, center=(0, 0)):
    return [(center[0] + radius * np.cos(a), center[1] + radius * np.sin(a)) for a in np.linspace(0, 2 * np.pi, sides, endpoint=False)]


def rounded(width, height, corner, steps=4):
    """A rectangle with round corners."""
    x, y = width / 2 - corner, height / 2 - corner
    return [(cx + corner * np.cos(a), cy + corner * np.sin(a)) for cx, cy, start in ((x, -y, -90), (x, y, 0), (-x, y, 90), (-x, -y, 180)) for a in np.radians(np.linspace(start, start + 90, steps + 1))]


def _soften(outline, bevel):
    """Cuts sharp corners off an outline. Returns the points and which way the edge faces at each."""
    points, normals = [], []
    for i, corner in enumerate(outline):
        before, after = corner - outline[i - 1], outline[(i + 1) % len(outline)] - corner
        lengths = np.linalg.norm(before), np.linalg.norm(after)
        before, after = before / lengths[0], after / lengths[1]
        n1, n2 = np.array([before[1], -before[0]]), np.array([after[1], -after[0]])
        if before @ after > ROUND_CORNER:
            middle = n1 + n2
            points.append(corner)
            normals.append(middle / np.linalg.norm(middle))
        else:
            k = min(bevel, lengths[0] * 0.45, lengths[1] * 0.45)
            points += [corner - before * k, corner + after * k]
            normals += [n1, n2]
    return np.array(points), np.array(normals)


def _fill(outline):
    """Splits a flat outline into triangles by cutting off one ear at a time."""
    cross = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    left, triangles = list(range(len(outline))), []
    while len(left) > 3:
        for i in range(len(left)):
            a, b, c = left[i - 1], left[i], left[(i + 1) % len(left)]
            pa, pb, pc = outline[a], outline[b], outline[c]
            if cross(pa, pb, pc) <= 1e-12:
                continue
            if not any(cross(pa, pb, outline[k]) > -1e-12 and cross(pb, pc, outline[k]) > -1e-12 and cross(pc, pa, outline[k]) > -1e-12 for k in left if k not in (a, b, c)):
                break
        else:
            i = 0
            a, b, c = left[-1], left[0], left[1]
        triangles.append((a, b, c))
        del left[i]
    return triangles + [tuple(left)]
