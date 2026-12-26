"""Builds assets/fighters/*.glb. Usage: python3 build_fighters.py ANIMATION_FILE [name ...]

ANIMATION_FILE is any clip of the animation library: the bones are read from it.
"""
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np

from characters import CHARACTERS
from glb import GlbWriter
from paints import painted
from skeleton import Skeleton

OUTPUT = Path(__file__).parents[2] / "assets/fighters"


def strongest_four(weights):
    joints = np.argsort(-weights, axis=1)[:, :4]
    values = np.take_along_axis(weights, joints, 1)
    return joints, values / values.sum(1, keepdims=True)


def build(name, animation_file):
    recipe = CHARACTERS[name]
    skeleton = Skeleton(animation_file, recipe.proportions)
    parts = recipe(skeleton).parts
    starts = np.cumsum([0] + [len(p.vertices) for p in parts])
    paint = [painted(p.paint, len(p.vertices), p.outlined) for p in parts]
    joints, weights = strongest_four(np.concatenate([p.weights for p in parts]))
    writer = GlbWriter()
    writer.skeleton(skeleton.names, skeleton.parents, skeleton.offsets, [turn.as_quat() for turn in skeleton.local], skeleton.matrices())
    writer.mesh(name, np.concatenate([p.vertices for p in parts]), np.concatenate([p.normals for p in parts]),
                np.concatenate([p.triangles + start for p, start in zip(parts, starts)]),
                np.concatenate([c for c, _ in paint]), np.concatenate([s for _, s in paint]), joints, weights)
    writer.group_under("Armature")   # the animation library expects this name
    writer.save(OUTPUT / f"{name}.glb")
    return f"{name}: {starts[-1]} corners, {sum(len(p.triangles) for p in parts)} triangles"


if __name__ == "__main__":
    names = sys.argv[2:] or list(CHARACTERS)
    with Pool() as pool:
        for line in pool.starmap(build, [(name, sys.argv[1]) for name in names]):
            print(line)
