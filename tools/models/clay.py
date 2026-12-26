"""Digital clay: simple shapes that melt into each other, turned into a smooth mesh that already knows its bones.

Every shape is a function that says how far a point is from its surface, which makes joining and cutting them easy.
"""
from dataclasses import dataclass

import fast_simplification
import numpy as np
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


def block(bone, center, half, turn=(0, 0, 0), round=0.02, taper=0.0):
    """A box with rounded edges. taper narrows it towards its top."""
    center, half = _v(center), _v(half)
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
    outlined: bool = True


def sculpt(lumps, paint, bones, melt=0.03, cuts=(), detail=0.012, keep=0.22, grow=0.0, outlined=True):
    """Joins lumps into one mesh. detail is the grid size in metres, keep the share of triangles that stay."""
    pad = detail * 3 + grow + melt * 0.5
    low = np.min([l.low for l in lumps], 0) - pad
    high = np.max([l.high for l in lumps], 0) + pad
    axes = [np.arange(low[i], high[i] + detail, detail) for i in range(3)]
    grid = np.stack(np.meshgrid(*axes, indexing="ij"), -1)

    def field(points):
        total = None
        for lump in lumps:
            d = lump.distance(points)
            total = d if total is None else _melt(total, d, melt)
        total = total - grow
        for cut in cuts:
            total = np.maximum(total, -cut.distance(points))
        return total

    vertices, triangles, _, _ = marching_cubes(field(grid), 0.0, spacing=(detail,) * 3)
    vertices = vertices + low
    if keep < 1:
        vertices, triangles = fast_simplification.simplify(vertices.astype(np.float32), triangles.astype(np.uint32), 1 - keep)
        vertices = vertices.astype(float)
    step = detail * 0.5
    slope = np.stack([field(vertices + e) - field(vertices - e) for e in np.eye(3) * step], 1)
    normals = slope / np.maximum(np.linalg.norm(slope, axis=1, keepdims=True), 1e-9)
    facing = np.einsum("ij,ij->i", np.cross(vertices[triangles[:, 1]] - vertices[triangles[:, 0]], vertices[triangles[:, 2]] - vertices[triangles[:, 0]]), normals[triangles[:, 0]])
    if facing.sum() < 0:
        triangles = triangles[:, ::-1]
    weights = np.zeros((len(vertices), len(bones)))
    distances = np.stack([lump.distance(vertices) for lump in lumps], 1)
    share = np.exp(-(distances - distances.min(1, keepdims=True)) / WEIGHT_BLEND)
    for i, lump in enumerate(lumps):
        weights[:, bones.index(lump.bone)] += share[:, i]
    return Clay(vertices, normals, triangles, weights / weights.sum(1, keepdims=True), paint, outlined)
