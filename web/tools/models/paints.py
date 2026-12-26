"""Reads shared/data/paints.json and writes paint into the corners of a mesh, so that a whole model needs only one material."""
import json
from pathlib import Path

import numpy as np

_FILE = json.loads((Path(__file__).parents[2] / "shared/data/paints.json").read_text())
PAINTS, SURFACES = _FILE["paints"], list(_FILE["surfaces"])


def painted(name, count):
    """For each corner: red, green, blue and the number of the surface."""
    paint = PAINTS[name]
    rgb = [int(paint["color"][i:i + 2], 16) for i in (1, 3, 5)]
    return np.tile(np.array(rgb + [SURFACES.index(paint["surface"])], np.uint8), (count, 1))
