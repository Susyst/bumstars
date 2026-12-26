class_name GroupPiece
extends MapPiece
## Several pieces that are placed and turned together, such as a deck with its stairs. Works well inside a ring.

func build() -> void:
	for part: Dictionary in spec.pieces:
		var copy := part.duplicate()
		var place_in_group: Array = part.get("position", [0, 0, 0])
		var at := position() + Vector3(place_in_group[0], place_in_group[1], place_in_group[2]).rotated(Vector3.UP, yaw())
		copy.position = [at.x, at.y, at.z]
		copy.yaw = rad_to_deg(yaw()) + float(part.get("yaw", 0.0))
		MapLoader.build_piece(map, copy)
