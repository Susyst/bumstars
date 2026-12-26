"""Digital clay: simple shapes that melt into each other, turned into a mesh that already knows its bones.

limb and ball are for bodies. strut, gem and block have flat faces and hard edges, for armour and machines.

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


def gem(bone, center, radii, turn=(0, 0, 0)):
    """An egg cut into 26 flat faces, like a gemstone."""
    center, radii = _v(center), np.broadcast_to(_v(radii), 3).astype(float)
    matrix = Rotation.from_euler("xyz", turn, degrees=True).as_matrix()
    faces = np.stack(np.meshgrid([-1, 0, 1], [-1, 0, 1], [-1, 0, 1]), -1).reshape(-1, 3).astype(float)
    faces = faces[np.abs(faces).sum(1) > 0] / radii
    faces /= np.linalg.norm(faces, axis=1, keepdims=True)
    reach = np.linalg.norm(faces * radii, axis=1) * 0.96

    def distance(p):
        return (((p - center) @ matrix) @ faces.T - reach).max(-1)

    return Lump(bone, distance, center - radii.max() * 1.15, center + radii.max() * 1.15)


def strut(bone, a, b, ra, rb, sides=8, flat=1.0, turn=0.0):
    """A bar with flat sides and flat ends. flat below 1 squashes it from front to back."""
    a, b = _v(a), _v(b)
    length = np.linalg.norm(b - a)
    along = (b - a) / length
    side = np.cross(along, [0, 0, 1.0])
    side = side / np.linalg.norm(side) if np.linalg.norm(side) > 1e-3 else np.array([1.0, 0, 0])
    front = np.cross(side, along)
    angles = np.radians(turn) + np.arange(sides) * 2 * np.pi / sides

    def distance(p):
        t = (p - a) @ along
        x, z = (p - a) @ side, ((p - a) @ front) / flat
        around = (x[..., None] * np.cos(angles) + z[..., None] * np.sin(angles)).max(-1)
        return np.maximum(around - (ra + (rb - ra) * np.clip(t / length, 0, 1)), np.abs(t - length / 2) - length / 2)

    r = max(ra, rb) * 1.2
    return Lump(bone, distance, np.minimum(a, b) - r, np.maximum(a, b) + r)


def block(bone, center, half, turn=(0, 0, 0), round=0.02, taper=0.0):
    """A box with its edges cut off at an angle. round is how much, taper narrows it towards its top."""
    center, half = _v(center), _v(half)
    matrix = Rotation.from_euler("xyz", turn, degrees=True).as_matrix()

    def distance(p):
        q = (p - center) @ matrix
        if taper:
            grow = 1 / (1 - taper * np.clip(q[..., 1:2] / half[1], -1, 1))
            q = q * np.concatenate([grow, np.ones_like(grow), grow], -1)
        d = np.abs(q) - half
        edges = np.stack([d[..., 0] + d[..., 1], d[..., 1] + d[..., 2], d[..., 0] + d[..., 2]], -1).max(-1)
        return np.maximum(d.max(-1), (edges + round) * 0.7071)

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


def folds(points, size):
    """Creases of loose cloth: long wavy ridges, 0 to 1."""
    x, y, z = np.moveaxis(points / size, -1, 0)
    wave = np.sin(y * 2.1 + 1.3 * np.sin(x * 1.7 + z * 1.1) + 0.8 * np.sin(z * 2.3 - x)) + 0.6 * np.sin(y * 3.7 - x * 2.2 + z * 1.9)
    return 1 - np.abs(wave) / 1.6


def _creased(vertices, triangles, sharp):
    """Splits corners wherever two faces meet at more than `sharp` degrees, so those edges look hard."""
    corners = triangles.reshape(-1)
    a, b, c = (vertices[triangles[:, i]] for i in range(3))
    area = np.cross(b - a, c - a)
    flat = area / np.maximum(np.linalg.norm(area, axis=1, keepdims=True), 1e-12)
    order = np.argsort(corners, kind="stable")
    counts = np.bincount(corners, minlength=len(vertices))
    starts = np.concatenate([[0], np.cumsum(counts)[:-1]])
    many = counts[corners]
    mine = np.repeat(np.arange(len(corners)), many)
    step = np.arange(len(mine)) - np.repeat(np.cumsum(many) - many, many)
    other = order[starts[corners][mine] + step] // 3
    close = (flat[mine // 3] * flat[other]).sum(1) > np.cos(np.radians(sharp))
    normals = np.zeros((len(corners), 3))
    np.add.at(normals, mine[close], area[other[close]])
    normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-12)
    keys = np.column_stack([corners, np.round(normals * 50).astype(int)])
    _, first, index = np.unique(keys, axis=0, return_index=True, return_inverse=True)
    return vertices[corners[first]], normals[first], index.reshape(-1, 3)


def sculpt(lumps, paint, bones, melt=0.03, cuts=(), detail=0.01, keep=0.16, grow=0.0, sharp=32, wrinkles=0.0, fold_size=0.05, muscles=()):
    """Joins lumps into one mesh. detail is the grid size in metres, keep the share of triangles that stay.

    muscles are lumps that sink in only a little, so that they stay visible. Edges steeper than `sharp` degrees stay hard. wrinkles is how deep the folds of cloth are, in metres."""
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
        for muscle in muscles:
            total = _melt(total, muscle.distance(points), 0.014)
        total = total - grow
        if wrinkles:
            total = total + wrinkles * (0.5 - folds(points, fold_size))
        for cut in cuts:
            total = np.maximum(total, -cut.distance(points))
        return total

    everything = [*lumps, *muscles]
    vertices, triangles, _, _ = marching_cubes(field(grid), 0.0, spacing=(detail,) * 3)
    vertices = vertices + low
    if keep < 1:
        vertices, triangles = fast_simplification.simplify(vertices.astype(np.float32), triangles.astype(np.uint32), 1 - keep)
        vertices = vertices.astype(float)
    vertices, normals, triangles = _creased(vertices, triangles, sharp)
    step = detail * 0.5
    slope = np.stack([field(vertices + e) - field(vertices - e) for e in np.eye(3) * step], 1)
    if (slope * normals).sum() < 0:
        triangles, normals = triangles[:, ::-1], -normals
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
