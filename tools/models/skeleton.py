"""The bones every fighter shares. They come from the animation library, stretched to each fighter's own proportions."""
import json
import struct
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation


class Skeleton:
    """Bone positions in the T-pose: x is the fighter's left, y is up, z is forward."""

    def __init__(self, animation_file, proportions=None):
        data = Path(animation_file).read_bytes()
        length = struct.unpack("<I", data[12:16])[0]
        document = json.loads(data[20:20 + length])
        nodes, joints = document["nodes"], document["skins"][0]["joints"]
        parent_of = {c: i for i, n in enumerate(nodes) for c in n.get("children", [])}
        ordered = []

        def visit(i):
            ordered.append(i)
            for child in nodes[i].get("children", []):
                if child in joints:
                    visit(child)

        visit(next(j for j in joints if parent_of.get(j) not in joints))
        self.names = [nodes[i]["name"] for i in ordered]
        self.parents = [ordered.index(parent_of[i]) if parent_of.get(i) in ordered else -1 for i in ordered]
        self.local = [Rotation.from_quat(nodes[i].get("rotation", [0, 0, 0, 1])) for i in ordered]
        self.offsets = np.array([nodes[i].get("translation", [0, 0, 0]) for i in ordered], float)
        for i, name in enumerate(self.names):
            for part, scale in (proportions or {}).items():
                if name.startswith(part):
                    self.offsets[i] = self.offsets[i] * scale
        self._place()
        self._stand_on_ground()
        self._add_grips()

    def __getitem__(self, name):
        return self.positions[self.names.index(name)]

    def _place(self):
        self.rotations, self.positions = [], np.zeros((len(self.names), 3))
        for i, p in enumerate(self.parents):
            self.rotations.append(self.local[i] if p < 0 else self.rotations[p] * self.local[i])
            self.positions[i] = self.offsets[i] if p < 0 else self.positions[p] + self.rotations[p].apply(self.offsets[i])

    def _stand_on_ground(self):
        """Longer or shorter legs move the hips, so that the soles stay at height zero."""
        pelvis = self.names.index("pelvis")
        lift = 0.10 - self["foot_l"][1]
        self.offsets[pelvis] += self.rotations[self.parents[pelvis]].inv().apply([0, lift, 0])
        self._place()

    def _add_grips(self):
        """Adds grip_l and grip_r: empty bones in the fists. A held item has +Y along the blade and +X along the edge."""
        for side in "lr":
            blade = self[f"index_01_{side}"] - self[f"pinky_01_{side}"]
            blade /= np.linalg.norm(blade)
            fingers = self[f"middle_01_{side}"] - self[f"hand_{side}"]
            fingers -= blade * (fingers @ blade)
            reach = np.linalg.norm(fingers)
            fingers /= reach
            palm = np.cross(blade, fingers)
            palm *= np.sign(palm @ (self[f"middle_03_{side}"] - self[f"middle_01_{side}"])) or 1.0
            turn = Rotation.from_matrix(np.stack([fingers, blade, np.cross(fingers, blade)], 1))
            spot = self[f"hand_{side}"] + fingers * reach * 1.0 + palm * 0.045
            hand = self.names.index(f"hand_{side}")
            self.names.append(f"grip_{side}")
            self.parents.append(hand)
            self.local.append(self.rotations[hand].inv() * turn)
            self.offsets = np.vstack([self.offsets, self.rotations[hand].inv().apply(spot - self.positions[hand])])
            self.rotations.append(turn)
            self.positions = np.vstack([self.positions, spot])

    def matrices(self):
        result = np.tile(np.eye(4), (len(self.names), 1, 1))
        for i, turn in enumerate(self.rotations):
            result[i, :3, :3], result[i, :3, 3] = turn.as_matrix(), self.positions[i]
        return result
