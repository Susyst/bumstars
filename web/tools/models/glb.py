"""Writes one model, with or without bones, as a .glb file. Colours live in the corners, so there are no textures."""
import json
import struct

import numpy as np

FLOAT, UBYTE, USHORT, UINT = 5126, 5121, 5123, 5125


class GlbWriter:
    def __init__(self):
        self.blob = bytearray()
        self.doc = {
            "asset": {"version": "2.0", "generator": "Bumstars tools/models"},
            "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "skins": [],
            "accessors": [], "bufferViews": [], "materials": [{"name": "painted"}],
        }

    def _accessor(self, array, component, kind, bounds=False, normalized=False) -> int:
        while len(self.blob) % 4:
            self.blob.append(0)
        self.doc["bufferViews"].append({"buffer": 0, "byteOffset": len(self.blob), "byteLength": array.nbytes})
        self.blob += array.tobytes()
        entry = {"bufferView": len(self.doc["bufferViews"]) - 1, "componentType": component, "count": len(array), "type": kind}
        if bounds:
            entry["min"], entry["max"] = array.min(0).tolist(), array.max(0).tolist()
        if normalized:
            entry["normalized"] = True
        self.doc["accessors"].append(entry)
        return len(self.doc["accessors"]) - 1

    def skeleton(self, names, parents, translations, rotations, global_matrices) -> None:
        nodes = self.doc["nodes"]
        for i, name in enumerate(names):
            node = {"name": name, "translation": translations[i].tolist(), "rotation": rotations[i].tolist()}
            children = [c for c, p in enumerate(parents) if p == i]
            if children:
                node["children"] = children
            nodes.append(node)
        inverse = np.linalg.inv(global_matrices).transpose(0, 2, 1).astype(np.float32)
        self.doc["skins"].append({"joints": list(range(len(names))), "inverseBindMatrices": self._accessor(inverse, FLOAT, "MAT4")})
        self.doc["scenes"][0]["nodes"].append(parents.index(-1))

    def mesh(self, name, positions, normals, triangles, color, cavity, joints=None, weights=None) -> None:
        attributes = {
            "POSITION": self._accessor(positions.astype(np.float32), FLOAT, "VEC3", bounds=True),
            "NORMAL": self._accessor(normals.astype(np.float32), FLOAT, "VEC3"),
            # The place at rest, so that textures stick to the body while it moves, and how hollow (0) or exposed (1) it is.
            "TEXCOORD_0": self._accessor(positions[:, :2].astype(np.float32), FLOAT, "VEC2"),
            "TEXCOORD_1": self._accessor(np.column_stack([positions[:, 2], cavity]).astype(np.float32), FLOAT, "VEC2"),
            "COLOR_0": self._accessor(color.astype(np.uint8), UBYTE, "VEC4", normalized=True),
        }
        node = {"name": name, "mesh": len(self.doc["meshes"])}
        if joints is not None:
            attributes["JOINTS_0"] = self._accessor(joints.astype(np.uint16), USHORT, "VEC4")
            attributes["WEIGHTS_0"] = self._accessor(weights.astype(np.float32), FLOAT, "VEC4")
            node["skin"] = 0
        indices = self._accessor(triangles.astype(np.uint32).reshape(-1), UINT, "SCALAR")
        self.doc["meshes"].append({"name": name, "primitives": [{"attributes": attributes, "indices": indices, "material": 0}]})
        self.doc["nodes"].append(node)
        self.doc["scenes"][0]["nodes"].append(len(self.doc["nodes"]) - 1)

    def group_under(self, name) -> None:
        self.doc["nodes"].append({"name": name, "children": self.doc["scenes"][0]["nodes"]})
        self.doc["scenes"][0]["nodes"] = [len(self.doc["nodes"]) - 1]

    def save(self, path) -> None:
        self.doc["buffers"] = [{"byteLength": len(self.blob)}]
        doc = {key: value for key, value in self.doc.items() if value != []}
        text = json.dumps(doc).encode()
        text += b" " * (-len(text) % 4)
        body = bytes(self.blob) + b"\0" * (-len(self.blob) % 4)
        with open(path, "wb") as file:
            file.write(struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(body)))
            file.write(struct.pack("<I4s", len(text), b"JSON") + text)
            file.write(struct.pack("<I4s", len(body), b"BIN\0") + body)
