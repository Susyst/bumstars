"""Builds build/models/fighters: outfits and robots with bones, and faces and hair that hang on the head bone.
Usage: python3 build_fighters.py ANIMATION_FILE [name ...]

ANIMATION_FILE is any clip of the animation library: the bones are read from it.
"""
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np

from anatomy import Sculptor
from characters import OUTFITS, ROBOTS
from clay import cavities
from glb import GlbWriter
from heads import FACES, HAIR
from paints import painted
from skeleton import Skeleton

OUTPUT = Path(__file__).parents[2] / "build/models/fighters"
BODIES = {**{f"outfit_{k}": v for k, v in OUTFITS.items()}, **ROBOTS}
HEADS = {**{f"face_{k}": v for k, v in FACES.items()}, **{f"hair_{k}": v for k, v in HAIR.items()}}


def strongest_four(weights):
    joints = np.argsort(-weights, axis=1)[:, :4]
    values = np.take_along_axis(weights, joints, 1)
    return joints, values / values.sum(1, keepdims=True)


def joined(parts):
    """Positions, normals, triangles, paint and exposure of all parts as one mesh."""
    starts = np.cumsum([0] + [len(p.vertices) for p in parts])
    return (np.concatenate([p.vertices for p in parts]), np.concatenate([p.normals for p in parts]), np.concatenate([p.triangles + start for p, start in zip(parts, starts)]),
            np.concatenate([painted(p.paint, len(p.vertices)) for p in parts]), cavities(parts))


def build_body(name, animation_file):
    recipe = BODIES[name]
    skeleton = Skeleton(animation_file, recipe.proportions)
    parts = recipe(skeleton).parts
    writer = GlbWriter()
    writer.skeleton(skeleton.names, skeleton.parents, skeleton.offsets, [turn.as_quat() for turn in skeleton.local], skeleton.matrices())
    writer.mesh(name, *joined(parts), *strongest_four(np.concatenate([p.weights for p in parts])))
    writer.group_under("Armature")   # the animation library expects this name
    return writer, parts


def build_head(name, animation_file):
    """Faces and hair are stored as seen from the head bone, so that they fit every outfit."""
    skeleton = Skeleton(animation_file)
    sculptor = Sculptor(skeleton)
    HEADS[name](sculptor)
    points, normals, *rest = joined(sculptor.parts)
    turn = skeleton.rotations[skeleton.names.index("head")].inv()
    writer = GlbWriter()
    writer.mesh(name, turn.apply(points - skeleton["head"]), turn.apply(normals), *rest)
    return writer, sculptor.parts


def build(name, animation_file):
    writer, parts = (build_body if name in BODIES else build_head)(name, animation_file)
    writer.save(OUTPUT / f"{name}.glb")
    return f"{name}: {sum(len(p.triangles) for p in parts)} triangles"


if __name__ == "__main__":
    names = sys.argv[2:] or [*BODIES, *HEADS]
    with Pool() as pool:
        for line in pool.starmap(build, [(name, sys.argv[1]) for name in names], 1):
            print(line)
