"""Digital clay: simple shapes that melt into each other, turned into a mesh that already knows its bones.

limb and ball are for bodies, pebble, tube and block for clothes, armour and machines, lock for hair, cloth for capes and drawing for details on a face.

Every shape is a function that says how far a point is from its surface, which makes joining and cutting them easy.
"""
from dataclasses import dataclass

import fast_simplification
import numpy as np
from scipy.ndimage import binary_fill_holes, gaussian_filter, map_coordinates
from scipy.spatial.transform import Rotation
from skimage.measure import marching_cubes

WEIGHT_BLEND = 0.022   # metres over which one bone hands over to the next


@dataclass
class Lump:
    bone: str
    distance: callable
    low: np.ndarray
    high: np.ndarray


def _v(p):
    return np.asarray(p, float)


def limb(bone, a, b, ra, rb, flat=1.0):
    """A cone with round ends. flat below 1 squashes it from front to back."""
    a, b = _v(a), _v(b)
    axis = b - a
    length = max(axis @ axis, 1e-9)
    squash = np.array([1, 1, 1 / flat])

    def distance(p):
        t = np.clip((p - a) @ axis / length, 0, 1)
        away = (p - a - t[..., None] * axis) * squash
        return np.sqrt((away * away).sum(-1)) - (ra + (rb - ra) * t)

    r = max(ra, rb)
    return Lump(bone, distance, np.minimum(a, b) - r, np.maximum(a, b) + r)


def ball(bone, center, radii, turn=(0, 0, 0)):
    """An egg shape. turn is in degrees around x, y and z."""
    center, radii = _v(center), np.broadcast_to(_v(radii), 3).astype(float)
    matrix = Rotation.from_euler("xyz", turn, degrees=True).as_matrix()

    def distance(p):
        q = (p - center) @ matrix
        k0 = np.sqrt(((q / radii) ** 2).sum(-1))
        k1 = np.sqrt(((q / radii ** 2) ** 2).sum(-1))
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)

    return Lump(bone, distance, center - radii.max(), center + radii.max())


def pebble(bone, center, radii, turn=(0, 0, 0), square=3.0):
    """Between an egg (square=2) and a rounded box (square=6). Good for helmets and plates."""
    center, radii = _v(center), np.broadcast_to(_v(radii), 3).astype(float)
    matrix = Rotation.from_euler("xyz", turn, degrees=True).as_matrix()

    def distance(p):
        q = np.abs((p - center) @ matrix) / radii
        size = np.maximum((q ** square).sum(-1) ** (1 / square), 1e-6)
        slope = (q / size[..., None]) ** (square - 1) / radii
        return (size - 1) / np.maximum(np.linalg.norm(slope, axis=-1), 1e-6)

    return Lump(bone, distance, center - radii.max() * 1.1, center + radii.max() * 1.1)


def tube(bone, a, b, ra, rb, round=0.006, flat=1.0):
    """A bar with flat ends and soft rims. flat below 1 squashes it from front to back."""
    a, b = _v(a), _v(b)
    length = np.linalg.norm(b - a)
    along = (b - a) / length
    side = np.cross(along, [0, 0, 1.0])
    side = side / np.linalg.norm(side) if np.linalg.norm(side) > 1e-3 else np.array([1.0, 0, 0])
    front = np.cross(side, along)

    def distance(p):
        t = (p - a) @ along
        away = np.hypot((p - a) @ side, ((p - a) @ front) / flat) - (ra + (rb - ra) * np.clip(t / length, 0, 1))
        d = np.stack([away + round, np.abs(t - length / 2) - length / 2 + round], -1)
        return np.linalg.norm(np.maximum(d, 0), axis=-1) + np.minimum(d.max(-1), 0) - round

    r = max(ra, rb) * 1.1
    return Lump(bone, distance, np.minimum(a, b) - r, np.maximum(a, b) + r)


def block(bone, center, half, turn=(0, 0, 0), round=0.02, taper=0.0):
    """A box with soft edges. taper narrows it towards its top."""
    center, half = _v(center), _v(half)
    round = min(round, half.min())
    matrix = Rotation.from_euler("xyz", turn, degrees=True).as_matrix()

    def distance(p):
        q = (p - center) @ matrix
        if taper:
            grow = 1 / (1 - taper * np.clip(q[..., 1:2] / half[1], -1, 1))
            q = q * np.concatenate([grow, np.ones_like(grow), grow], -1)
        d = np.abs(q) - (half - round)
        return np.sqrt((np.maximum(d, 0) ** 2).sum(-1)) + np.minimum(d.max(-1), 0) - round

    reach = np.linalg.norm(half) * (1 + abs(taper))
    return Lump(bone, distance, center - reach, center + reach)


def lock(bone, points, width, thick, outward, tip=0.12):
    """A chunky strand of hair along a curve through three points, widest near its root and ending in a point."""
    start, middle, end = (_v(p) for p in points)
    outward = _v(outward) / np.linalg.norm(outward)
    steps = np.linspace(0, 1, 9)[:, None]
    bend = 2 * middle - (start + end) / 2
    line = (1 - steps) ** 2 * start + 2 * steps * (1 - steps) * bend + steps ** 2 * end
    size = np.interp(steps[:, 0], [0, 0.35, 1], [0.8, 1, tip])

    def distance(p):
        nearest = None
        for i in range(len(line) - 1):
            along = line[i + 1] - line[i]
            t = np.clip((p - line[i]) @ along / (along @ along), 0, 1)
            away = p - line[i] - t[..., None] * along
            height = away @ outward
            side = np.linalg.norm(away - height[..., None] * outward, axis=-1)
            share = size[i] + (size[i + 1] - size[i]) * t
            # Between an oval and a diamond, which gives each strand a soft ridge.
            d = (((side / width) ** 1.6 + (np.abs(height) / thick) ** 1.6) ** (1 / 1.6) - share) * min(width, thick)
            nearest = d if nearest is None else np.minimum(nearest, d)
        return nearest

    return Lump(bone, distance, line.min(0) - max(width, thick), line.max(0) + max(width, thick))


def cloth(bone, a, b, wide_a, wide_b, thick=0.011, wrap=0.05, folds=0.012, waves=2.5):
    """A hanging strip from a to b, seen from the front. wrap bends its sides forward."""
    a, b = _v(a), _v(b)
    down = (b - a)[1:]
    length = np.linalg.norm(down)
    down = down / length
    back = np.array([-down[1], down[0]])

    def distance(p):
        t = (p[..., 1:] - a[1:]) @ down
        share = np.clip(t / length, 0, 1)
        wide = wide_a + (wide_b - wide_a) * share
        across = (p[..., 0] - a[0] - (b[0] - a[0]) * share) / wide
        shift = wrap * np.clip(np.abs(across), 0, 1.2) ** 2 + folds * (0.4 + 0.6 * share) * np.cos(across * np.pi * waves)
        sheet = np.abs((p[..., 1:] - a[1:]) @ back * np.sign(back[1]) - shift) - thick
        return np.maximum(np.maximum(sheet, (np.abs(across) - 1) * wide), np.maximum(-t, t - length)) * 0.7

    reach = np.array([max(wide_a, wide_b) + 0.02, thick + 0.03, wrap * 1.5 + folds + thick + 0.03])
    return Lump(bone, distance, np.minimum(a, b) - reach, np.maximum(a, b) + reach)


def drawing(bone, outline, near, far):
    """A flat drawing, given as x, y points, pushed through the body from depth `near` to `far`."""
    outline = np.asarray(outline, float)

    def distance(p):
        spot = p[..., None, :2]
        start, edge = outline, np.roll(outline, -1, 0) - outline
        t = np.clip(((spot - start) * edge).sum(-1) / np.maximum((edge ** 2).sum(-1), 1e-12), 0, 1)
        away = np.linalg.norm(spot - start - t[..., None] * edge, axis=-1).min(-1)
        end = start + edge
        x, y = p[..., 0:1], p[..., 1:2]
        crossing = ((start[:, 1] > y) != (end[:, 1] > y)) & (x < edge[:, 0] * (y - start[:, 1]) / np.where(edge[:, 1] == 0, 1e-12, edge[:, 1]) + start[:, 0])
        flat = np.where(crossing.sum(-1) % 2 == 1, -away, away)
        return np.maximum(flat, np.maximum(near - p[..., 2], p[..., 2] - far))

    return Lump(bone, distance, np.array([*outline.min(0), near]), np.array([*outline.max(0), far]))


def plane(point, normal):
    """Everything on the side the normal points to. Only for cutting."""
    point, normal = _v(point), _v(normal) / np.linalg.norm(normal)
    return Lump("", lambda p: -((p - point) @ normal), point, point)


def _melt(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


@dataclass
class Clay:
    vertices: np.ndarray
    normals: np.ndarray
    triangles: np.ndarray
    weights: np.ndarray   # one column for each bone name
    paint: str


def sculpt(lumps, paint, bones, melt=0.03, cuts=(), detail=0.01, keep=0.075, grow=0.0, features=(), feature_melt=0.012, cut_melt=0.006, within=()):
    """Joins lumps into one smooth mesh. detail is the grid size in metres, keep the share of triangles that stay.

    features are lumps that melt in less, so that they stay visible. Only what lies inside all `within` shapes is kept,
    which with a little `grow` lays thin patches on a body, such as lips on a face."""
    pad = detail * 3 + grow + melt * 0.5
    low = np.min([l.low for l in lumps], 0) - pad
    high = np.max([l.high for l in lumps], 0) + pad
    for shape in within:
        low, high = np.maximum(low, shape.low - detail * 2), np.minimum(high, shape.high + detail * 2)
    axes = [np.arange(low[i], high[i] + detail, detail) for i in range(3)]
    grid = np.stack(np.meshgrid(*axes, indexing="ij"), -1)

    def field(points):
        total = None
        for lump in lumps:
            d = lump.distance(points)
            total = d if total is None else _melt(total, d, melt)
        for feature in features:
            total = _melt(total, feature.distance(points), feature_melt)
        total = total - grow
        for cut in cuts:
            total = -_melt(-total, cut.distance(points), cut_melt)
        for shape in within:
            total = np.maximum(total, shape.distance(points))
        return total

    vertices, triangles, _, _ = marching_cubes(field(grid), 0.0, spacing=(detail,) * 3)
    vertices = vertices + low
    vertices, triangles = fast_simplification.simplify(vertices.astype(np.float32), triangles.astype(np.uint32), 1 - keep)
    vertices = vertices.astype(float)
    # The slope of the clay itself gives smoother shading than the triangles would.
    step = detail * 0.7
    slope = np.stack([field(vertices + e) - field(vertices - e) for e in np.eye(3) * step], 1)
    normals = slope / np.maximum(np.linalg.norm(slope, axis=1, keepdims=True), 1e-9)
    facing = np.einsum("ij,ij->i", np.cross(vertices[triangles[:, 1]] - vertices[triangles[:, 0]], vertices[triangles[:, 2]] - vertices[triangles[:, 0]]), normals[triangles[:, 0]])
    if facing.sum() < 0:
        triangles = triangles[:, ::-1]
    everything = [*lumps, *features]
    weights = np.zeros((len(vertices), len(bones)))
    distances = np.stack([lump.distance(vertices) for lump in everything], 1)
    share = np.exp(-(distances - distances.min(1, keepdims=True)) / WEIGHT_BLEND)
    for i, lump in enumerate(everything):
        weights[:, bones.index(lump.bone)] += share[:, i]
    return Clay(vertices, normals, triangles, weights / weights.sum(1, keepdims=True), paint)


def cavities(parts, cell=0.008):
    """How open the space around each corner is: 0 deep in a hollow, 0.5 on a flat face, 1 on a sharp edge."""
    points = np.concatenate([p.vertices for p in parts])
    low = points.min(0) - cell * 12
    size = np.ceil((points.max(0) + cell * 12 - low) / cell).astype(int)
    solid = np.zeros(size, np.float32)
    for part in parts:
        solid[_filled(part, low, cell, size)] = 1
    at = ((points - low) / cell - 0.5).T
    edge = 1 - map_coordinates(gaussian_filter(solid, 1.3), at, order=1)
    room = 1 - map_coordinates(gaussian_filter(solid, 5.0), at, order=1)
    return np.clip(0.5 + (edge - 0.5) * 0.8 + np.minimum(room - 0.5, 0) * 1.3, 0, 1)


def _filled(part, low, cell, size):
    """The grid cells inside a closed mesh: everything that can't be reached from outside its skin."""
    a, b, c = (part.vertices[part.triangles[:, i]] for i in range(3))
    longest = np.max([np.linalg.norm(b - a, axis=1), np.linalg.norm(c - a, axis=1), np.linalg.norm(c - b, axis=1)], 0)
    steps = np.maximum(np.ceil(longest / (cell * 0.6)).astype(int), 1)
    skin = np.zeros(size, bool)
    for n in np.unique(steps):
        group = steps == n
        u, v = np.meshgrid(np.arange(n + 1) / n, np.arange(n + 1) / n)
        inside = u + v <= 1.0001
        u, v = u[inside][:, None, None], v[inside][:, None, None]
        spots = ((a[group] + u * (b - a)[group] + v * (c - a)[group]).reshape(-1, 3) - low) / cell
        skin[tuple(spots.astype(int).T)] = True
    return binary_fill_holes(skin)
