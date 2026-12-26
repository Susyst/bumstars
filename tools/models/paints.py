"""Reads data/paints.json and writes paint into the corners of a mesh, so that a whole model needs only one material."""
import json
from pathlib import Path

import numpy as np

PAINTS = json.loads((Path(__file__).parents[2] / "data/paints.json").read_text())["paints"]


def painted(name, count, outlined=True):
    """Colour (red, green, blue, outline width) and shine (gloss, glow) for a number of corners."""
    paint = PAINTS[name]
    rgb = [int(paint["color"][i:i + 2], 16) for i in (1, 3, 5)]
    color = np.tile(np.array(rgb + [255 if outlined else 0], np.uint8), (count, 1))
    shine = np.tile(np.array([paint.get("gloss", 0.0), paint.get("glow", 0.0)], np.float32), (count, 1))
    return color, shine
