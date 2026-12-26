"""Trees, rocks and ruins, sculpted with Blender: build/models/props/*.glb. Usage: python3 scenery.py [name ...]

Needs Blender's Python module (pip install bpy). Blender counts z as up, so everything here does too.
"""
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Euler, Vector, noise

from kit import Model

PROPS = Path(__file__).parents[2] / "build/models/props"


class Sculpture:
    """One prop made from several Blender objects. Each object gets one paint, or two: one for faces that look up."""

    def __init__(self, seed=1):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.model = Model()
        self.random = np.random.default_rng(seed)

    # --- Shapes ---

    def ball(self, at, radius, squash=(1, 1, 1), detail=3):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=radius, location=at)
        shape = bpy.context.object
        shape.scale = squash
        return shape

    def cube(self, at, size, turn=(0, 0, 0)):
        bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=Euler([math.radians(a) for a in turn]))
        shape = bpy.context.object
        shape.scale = size
        return shape

    def cone(self, at, low, high, tall, sides=12, turn=(0, 0, 0)):
        """at is the middle of its foot."""
        bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=low, radius2=high, depth=tall, location=Vector(at) + Vector((0, 0, tall / 2)), rotation=Euler([math.radians(a) for a in turn]))
        return bpy.context.object

    def branches(self, lines, smooth=1):
        """A trunk with branches. lines holds lists of (point, thickness)."""
        points, edges, thick = [], [], []
        for line in lines:
            for i, (point, wide) in enumerate(line):
                near = [k for k, p in enumerate(points) if np.allclose(p, point, atol=1e-4)]
                index = near[0] if near else len(points)
                if not near:
                    points.append(point)
                    thick.append(wide)
                if i:
                    edges.append((last, index))
                last = index
        mesh = bpy.data.meshes.new("branches")
        mesh.from_pydata(points, edges, [])
        shape = bpy.data.objects.new("branches", mesh)
        bpy.context.collection.objects.link(shape)
        bpy.context.view_layer.objects.active = shape
        self.modify(shape, "SKIN", use_smooth_shade=True)
        for vertex, wide in zip(mesh.skin_vertices[0].data, thick):
            vertex.radius = (wide, wide)
        mesh.skin_vertices[0].data[0].use_root = True
        self.modify(shape, "SUBSURF", levels=smooth)
        return shape

    # --- Changes to a shape ---

    def modify(self, shape, kind, **settings):
        change = shape.modifiers.new(kind, kind)
        for name, value in settings.items():
            setattr(change, name, value)
        return change

    def bevel(self, shape, width, steps=2):
        self._apply_scale(shape)
        self.modify(shape, "BEVEL", width=width, segments=steps)

    def roughen(self, shape, strength, size=1.0, keep_foot=False):
        """Pushes the surface in and out with soft noise."""
        self._bake(shape)
        offset = Vector(self.random.uniform(-50, 50, 3))
        for vertex in shape.data.vertices:
            amount = noise.noise(vertex.co / size + offset) * strength
            if not keep_foot or vertex.co.z > 0.05:
                vertex.co += vertex.normal * amount

    def simplify(self, shape, share):
        self.modify(shape, "DECIMATE", ratio=share)

    def melt(self, shapes, detail):
        """Joins shapes into one skin without seams."""
        for shape in bpy.context.view_layer.objects:
            shape.select_set(shape in shapes)
        bpy.context.view_layer.objects.active = shapes[0]
        for shape in shapes:
            self._bake(shape)
        bpy.ops.object.join()
        self.modify(shapes[0], "REMESH", mode="VOXEL", voxel_size=detail)
        self.modify(shapes[0], "SMOOTH", factor=0.6, iterations=4)
        return shapes[0]

    def _apply_scale(self, shape):
        shape.data.transform(shape.matrix_basis)
        shape.matrix_basis.identity()

    def _bake(self, shape):
        """Turns modifiers into real corners."""
        bpy.context.view_layer.update()
        solid = bpy.data.meshes.new_from_object(shape.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        solid.transform(shape.matrix_basis)
        shape.modifiers.clear()
        shape.data = solid
        shape.matrix_basis.identity()

    # --- Painting ---

    def paint(self, shape, paint, top=None, steepness=0.55, smooth=True, foot=None):
        """top paints the faces that look up. steepness says how much up. foot paints everything below that height darker."""
        self._bake(shape)
        mesh = shape.data
        mesh.calc_loop_triangles()
        points = np.array([v.co for v in mesh.vertices])
        soft = np.array([v.normal for v in mesh.vertices])
        faces = np.array([t.vertices for t in mesh.loop_triangles])
        flat = np.array([t.normal for t in mesh.loop_triangles])
        up = flat[:, 2] > steepness if top else np.zeros(len(faces), bool)
        for chosen, color in ((~up, paint), (up, top)):
            if chosen.any():
                self._add(points, soft, faces[chosen], flat[chosen], color, smooth)
        bpy.data.objects.remove(shape)

    def _add(self, points, soft, faces, flat, color, smooth):
        turn = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]])   # z up to y up
        if smooth:
            used, corners = np.unique(faces, return_inverse=True)
            corner_points, normals, corners = points[used], soft[used], corners.reshape(-1, 3)
        else:
            corner_points, normals = points[faces].reshape(-1, 3), np.repeat(flat, 3, 0)
            corners = np.arange(len(corner_points)).reshape(-1, 3)
        height = corner_points[:, 2]
        open_air = np.clip(0.3 + 0.35 * (normals[:, 2] + 1) / 2 + 0.1 * (height - height.min()) / (np.ptp(height) + 1e-6), 0, 1)
        self.model._add(corner_points @ turn.T, normals @ turn.T, corners, color, (0, 0, 0), (0, 0, 0), open_air)


# --- Trees ---

def _crown(s, clumps, paint, top, share=0.5):
    """Leaves: balls melted into one lumpy cloud."""
    crown = s.melt([s.ball(at, size, (1, 1, 0.82)) for at, size in clumps], 0.22)
    s.roughen(crown, 0.22, 0.55)
    s.simplify(crown, share)
    s.paint(crown, paint, top, 0.35)


def _broadleaf(paint, top, seed):
    s = Sculpture(seed)
    trunk = [((0, 0, -0.3), 0.42), ((0.05, 0, 0.5), 0.27), ((0.12, 0.05, 1.7), 0.22), ((0.0, 0, 3.0), 0.17)]
    roots = [[((0, 0, -0.3), 0.42), ((math.cos(a) * 0.75, math.sin(a) * 0.75, -0.25), 0.12)] for a in (0.4, 2.4, 4.6)]
    arms = [[trunk[2], ((0.9, 0.2, 2.8), 0.1)], [trunk[2], ((-0.8, -0.3, 2.9), 0.1)]]
    s.paint(s.branches([trunk] + roots + arms), "bark")
    _crown(s, [((0, 0, 4.1), 1.45), ((1.15, 0.3, 3.4), 0.95), ((-1.05, -0.35, 3.5), 1.0), ((0.1, 1.05, 3.6), 0.9), ((0.2, -1.1, 3.7), 0.85), ((-0.2, 0.2, 5.0), 0.9)], paint, top, 0.42)
    return s.model


def oak():
    return _broadleaf("green", "leaf_light", 4)


def blossom_tree():
    return _broadleaf("blossom", "blossom_light", 9)


def autumn_tree():
    return _broadleaf("autumn", "autumn_light", 14)


def _pine(paint, top, snow=False):
    s = Sculpture(2)
    s.paint(s.cone((0, 0, -0.3), 0.3, 0.14, 2.4, 8), "bark")
    for i in range(4):
        size, foot = 1.75 - i * 0.38, 1.1 + i * 1.05
        layer = s.cone((0, 0, foot), size, size * 0.12, 1.75, 18)
        s._bake(layer)
        for vertex in layer.data.vertices:   # every second corner hangs lower, like tips of branches
            around = math.atan2(vertex.co.y, vertex.co.x)
            if vertex.co.z < foot + 0.1 and vertex.co.xy.length > 0.1:
                tip = 0.5 + 0.5 * math.cos(around * 9 + i)
                vertex.co.xy *= 0.86 + 0.2 * tip
                vertex.co.z -= 0.28 * tip
        s.modify(layer, "BEVEL", width=0.06, segments=1)
        s.paint(layer, paint)
        cap = s.cone((0, 0, foot + 0.62), size * 0.66, size * 0.1, 1.2, 14)
        s.roughen(cap, 0.18, 0.4)
        s.paint(cap, top)
    return s.model


def pine():
    return _pine("pine", "pine_light")


def snow_pine():
    return _pine("pine", "snow")


def charred_tree():
    s = Sculpture(3)
    trunk = [((0, 0, -0.3), 0.36), ((0.1, 0, 1.2), 0.25), ((-0.1, 0.1, 2.5), 0.19), ((0.25, 0, 3.8), 0.08), ((0.6, 0, 4.6), 0.03)]
    arms = [[trunk[1], ((0.9, 0.2, 2.2), 0.11), ((1.2, 0.5, 3.2), 0.04)], [trunk[2], ((-0.95, 0.1, 3.3), 0.1), ((-1.2, -0.3, 4.3), 0.03)], [trunk[2], ((0.1, -0.8, 3.4), 0.07), ((0.4, -1.1, 4.1), 0.03)]]
    s.paint(s.branches([trunk] + arms), "charred")
    for at, size in (((0.6, 0, 4.6), 0.14), ((1.2, 0.5, 3.2), 0.13), ((-1.2, -0.3, 4.3), 0.15), ((0.4, -1.1, 4.1), 0.12)):
        s.paint(s.ball(at, size, detail=1), "lava", smooth=False)
    return s.model


# --- Rocks ---

def _rock(s, at, size, squash, paint, top, share=0.22):
    rock = s.ball(at, size, squash, 4)
    s.roughen(rock, size * 0.55, size * 0.8)
    s.simplify(rock, share)
    s.paint(rock, paint, top, 0.62, smooth=False)


def _rocks(paint, top):
    s = Sculpture(6)
    _rock(s, (0, 0, 0.7), 1.5, (1.15, 0.95, 0.95), paint, top)
    _rock(s, (1.5, 0.5, 0.3), 0.75, (1, 1, 0.8), paint, top, 0.12)
    _rock(s, (-1.2, -0.8, 0.2), 0.6, (1.1, 1, 0.8), paint, top, 0.12)
    return s.model


def rocks():
    return _rocks("rock", "moss")


def snow_rocks():
    return _rocks("rock", "snow")


def lava_rocks():
    return _rocks("basalt", "basalt_light")


def basalt_columns():
    """Six-sided pillars of cooled lava, with light in the cracks."""
    s = Sculpture(8)
    spots = [(0, 0, 5.2)] + [(math.cos(a) * 1.0, math.sin(a) * 1.0, h) for a, h in zip(np.arange(6) * math.pi / 3, (4.1, 2.6, 3.4, 4.6, 1.9, 3.0))]
    for x, y, tall in spots:
        column = s.cone((x, y, -0.4), 0.56, 0.52, tall + 0.4, 6, (0, 0, 30))
        s.bevel(column, 0.07, 1)
        s.paint(column, "basalt", "basalt_light", 0.8, smooth=False)
    s.paint(s.cone((0, 0, -0.2), 1.62, 1.35, 0.42, 14), "lava", smooth=False)
    return s.model


def crystals():
    s = Sculpture(5)
    for x, y, tall, lean, turn in ((0, 0, 3.0, 0, 0), (0.7, 0.2, 1.9, 24, 20), (-0.6, 0.3, 2.1, -22, -15), (0.1, -0.7, 1.5, 8, 95), (-0.3, 0.75, 1.3, -12, 80)):
        shard = s.cone((x, y, -0.2), 0.34, 0.42, tall * 0.7, 6, (0, lean, turn))
        s.paint(shard, "ice", smooth=False)
        way = Euler((0, math.radians(lean), math.radians(turn))).to_matrix() @ Vector((0, 0, 1))
        middle = Vector((x, y, -0.2 + tall * 0.35))
        tip = s.cone((0, 0, 0), 0.42, 0.02, tall * 0.35, 6)
        tip.rotation_euler = Euler((0, math.radians(lean), math.radians(turn)))
        tip.location = middle + way * (tall * 0.35 + tall * 0.175)
        s.paint(tip, "snow_shade", smooth=False)
    _rock(s, (0, 0, 0), 0.9, (1.2, 1.1, 0.4), "rock", "snow", 0.1)
    return s.model


# --- Buildings of old ---

def _pillar(s, tall, broken=False):
    for size, foot, thick in ((1.35, 0, 0.35), (1.1, 0.33, 0.25)):
        block = s.cube((0, 0, foot + thick / 2), (size, size, thick))
        s.bevel(block, 0.05)
        s.paint(block, "rock_light", "concrete_warm", 0.8)
    height = 0.55
    while height < tall - 0.4:
        drum = s.cone((s.random.uniform(-0.03, 0.03), s.random.uniform(-0.03, 0.03), height), 0.43, 0.41, 0.86, 14, (0, 0, s.random.uniform(0, 40)))
        s.bevel(drum, 0.05, 1)
        s.paint(drum, "concrete_warm")
        height += 0.88
    if broken:
        chunk = s.cone((0, 0, height), 0.42, 0.2, 0.5, 9, (14, 8, 0))
        s.roughen(chunk, 0.2, 0.4)
        s.paint(chunk, "concrete_warm", "moss", 0.6, smooth=False)
    else:
        for size, thick in ((1.05, 0.2), (1.3, 0.28)):
            block = s.cube((0, 0, height + thick / 2), (size, size, thick))
            s.bevel(block, 0.05)
            s.paint(block, "rock_light", "moss", 0.8)
            height += thick
    return height


def ruin_pillar():
    s = Sculpture(1)
    _pillar(s, 5.2)
    return s.model


def broken_pillar():
    s = Sculpture(2)
    _pillar(s, 2.6, True)
    return s.model


def ruin_arch():
    """Stone gate, 5 m wide and 6 m high."""
    s = Sculpture(3)
    for side in (-1, 1):
        for i in range(4):
            block = s.cube((side * 2.6, 0, 0.5 + i * 1.02), (1.3 + s.random.uniform(-0.08, 0.08), 1.3, 1.0), (0, 0, s.random.uniform(-3, 3)))
            s.bevel(block, 0.08)
            s.paint(block, "rock_light" if i % 2 else "concrete_warm", "moss", 0.8)
    for i in range(7):
        angle = math.pi * (i + 0.5) / 7
        block = s.cube((math.cos(angle) * 2.6, 0, 4.1 + math.sin(angle) * 2.0), (0.95, 1.35 if i == 3 else 1.2, 1.15), (0, -math.degrees(angle) + 90, 0))
        s.bevel(block, 0.08)
        s.paint(block, "gold" if i == 3 else "rock_light", "moss", 0.6)
    return s.model


def shrine_roof():
    """A curved roof on four posts, 9 m wide, for the middle of a map."""
    s = Sculpture(4)
    for x in (-3, 3):
        for y in (-3, 3):
            post = s.cone((x, y, 0), 0.3, 0.26, 4.3, 12)
            s.paint(post, "red")
            foot = s.cube((x, y, 0.15), (0.9, 0.9, 0.3))
            s.bevel(foot, 0.05)
            s.paint(foot, "rock_light")
    for z, size, tall, paint in ((4.2, 5.0, 1.5, "teal"), (5.6, 2.7, 1.5, "teal")):
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=12, y_subdivisions=12, size=size * 2, location=(0, 0, 0))
        roof = bpy.context.object
        for vertex in roof.data.vertices:
            out = max(abs(vertex.co.x), abs(vertex.co.y)) / size
            corner = min(abs(vertex.co.x), abs(vertex.co.y)) / size
            vertex.co.z = z + tall * max(1 - out, 0) ** 1.5 + 0.75 * out ** 3 * corner ** 3
        s.modify(roof, "SOLIDIFY", thickness=0.22, offset=-1)
        s.paint(roof, "orange", paint, 0.2)
    s.paint(s.cone((0, 0, 7.0), 0.16, 0.05, 1.2, 10), "gold")
    s.paint(s.ball((0, 0, 7.4), 0.3, detail=2), "gold")
    for x in (-4.4, 4.4):
        for y in (-4.4, 4.4):
            s.paint(s.ball((x, y, 4.0), 0.27, (1, 1, 1.25), 2), "glow_warm")
    return s.model


def stone_lantern():
    s = Sculpture(5)
    for at, size, paint in (((0, 0, 0.12), (0.8, 0.8, 0.24), "rock"), ((0, 0, 0.7), (0.3, 0.3, 1.0), "rock_light"), ((0, 0, 1.3), (0.72, 0.72, 0.2), "rock"), ((0, 0, 1.62), (0.42, 0.42, 0.48), "glow_warm"), ((0, 0, 1.95), (0.95, 0.95, 0.16), "rock")):
        block = s.cube(at, size)
        s.bevel(block, 0.04)
        s.paint(block, paint, "moss" if at[2] > 1.9 else None, 0.8)
    s.paint(s.cone((0, 0, 2.02), 0.42, 0.06, 0.35, 4, (0, 0, 45)), "rock", smooth=False)
    return s.model


# --- Docks ---

def dock_crane():
    """A harbour crane, 17 m high, that reaches over the water."""
    s = Sculpture(6)
    for x in (-2.4, 2.4):
        for y in (-2.4, 2.4):
            leg = s.cube((x, y, 5), (0.6, 0.6, 10))
            s.bevel(leg, 0.08)
            s.paint(leg, "orange")
    for z in (3.4, 9.8):
        for turn in (0, 90):
            for side in (-2.4, 2.4):
                at = (0, side, z) if turn == 0 else (side, 0, z)
                bar = s.cube(at, (5.2, 0.4, 0.45), (0, 0, turn))
                s.bevel(bar, 0.06)
                s.paint(bar, "white")
    cabin = s.cube((0, 0, 11.4), (4.2, 3.6, 2.6))
    s.bevel(cabin, 0.25, 3)
    s.paint(cabin, "white")
    s.paint(s.cube((0, -1.75, 11.6), (3.2, 0.25, 1.1)), "glass", smooth=False)
    for x in (-0.9, 0.9):
        boom = s.cube((x, -7.5, 13.4), (0.45, 21, 0.6), (4, 0, 0))
        s.bevel(boom, 0.06)
        s.paint(boom, "orange")
    for i in range(9):
        s.paint(s.cube((0, -17 + i * 2.3, 14.05 - i * 0.16), (1.6, 0.25, 0.25), (4, 0, 0)), "white", smooth=False)
    mast = s.cube((0, 0.5, 15), (0.6, 0.6, 5))
    s.bevel(mast, 0.08)
    s.paint(mast, "orange")
    s.paint(s.branches([[((0, 0.5, 17.4), 0.07), ((0, -15, 14.3), 0.07)]], 0), "dark_steel")
    s.paint(s.branches([[((0, -13, 13.8), 0.06), ((0, -13, 8.0), 0.06)]], 0), "dark_steel")
    hook = s.cube((0, -13, 7.7), (0.9, 0.6, 0.7))
    s.bevel(hook, 0.1)
    s.paint(hook, "yellow")
    return s.model


def boat():
    s = Sculpture(7)
    hull = s.cube((0, 0, 0.5), (3.4, 9.0, 1.7))
    s._apply_scale(hull)
    s.modify(hull, "SUBSURF", levels=3, subdivision_type="SIMPLE")
    s._bake(hull)
    for vertex in hull.data.vertices:
        forward = max(-vertex.co.y - 0.5, 0) / 4.0
        vertex.co.x *= (1 - forward ** 2 * 0.92) * (0.72 + 0.28 * (vertex.co.z + 0.35) / 1.7)
        vertex.co.z += forward ** 2 * 0.7
    s.modify(hull, "BEVEL", width=0.06, segments=1)
    s.paint(hull, "blue", "plank", 0.7, smooth=False)
    cabin = s.cube((0, 1.6, 2.3), (2.2, 3.0, 1.9))
    s.bevel(cabin, 0.22, 3)
    s.paint(cabin, "white")
    s.paint(s.cube((0, 1.6, 2.6), (2.28, 2.3, 0.7)), "glass", smooth=False)
    roof = s.cube((0, 1.6, 3.35), (2.7, 3.5, 0.22))
    s.bevel(roof, 0.08)
    s.paint(roof, "orange")
    s.paint(s.cone((0, 2.4, 3.4), 0.3, 0.26, 1.2, 14), "red")
    return s.model


def palm():
    s = Sculpture(8)
    trunk = [((0, 0, -0.3), 0.3), ((0.15, 0, 1.4), 0.2), ((0.5, 0, 3.0), 0.17), ((1.1, 0, 4.7), 0.14)]
    s.paint(s.branches([trunk]), "bark")
    for i in range(8):
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=7, y_subdivisions=2, size=1)
        leaf = bpy.context.object
        for vertex in leaf.data.vertices:
            along = vertex.co.x + 0.5
            wide = math.sin(math.pi * min(along * 0.9 + 0.08, 1)) * 0.95
            vertex.co = (along * 2.6, vertex.co.y * wide, 0.55 * math.sin(along * 2.2) - along ** 2 * 1.35 - abs(vertex.co.y) * wide * 0.5)
        s.modify(leaf, "SOLIDIFY", thickness=0.07)
        leaf.rotation_euler = (0, 0, i * math.pi / 4 + 0.2)
        leaf.location = (1.1, 0, 4.7)
        s.paint(leaf, "green" if i % 2 else "leaf_light")
    for x, y in ((0.2, 0.1), (-0.15, 0.2), (0.0, -0.22)):
        s.paint(s.ball((1.1 + x, y, 4.5), 0.18, detail=2), "bark")
    return s.model


SCENERY = {f.__name__: f for f in (oak, blossom_tree, autumn_tree, pine, snow_pine, charred_tree, palm, rocks, snow_rocks, lava_rocks, basalt_columns, crystals,
                                  ruin_pillar, broken_pillar, ruin_arch, shrine_roof, stone_lantern, dock_crane, boat)}

if __name__ == "__main__":
    for name in sys.argv[1:] or SCENERY:
        print(SCENERY[name]().save(PROPS / f"{name}.glb"))
