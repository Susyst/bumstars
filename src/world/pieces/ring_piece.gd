class_name RingPiece
extends MapPiece
## Repeats another piece in a circle, or in part of one with "arc_degrees". Each copy faces the middle.

func build() -> void:
	var count := int(number("count", 4))
	for i in count:
		var angle := number("start_degrees", 0.0) + number("arc_degrees", 360.0) * i / count
		var direction := Vector3.RIGHT.rotated(Vector3.UP, deg_to_rad(angle))
		var at := position() + direction * number("radius", 10.0)
		var copy: Dictionary = spec.piece.duplicate()
		copy.position = [at.x, at.y, at.z]
		copy.yaw = angle - 90.0 + float(copy.get("yaw", 0.0))
		MapLoader.build_piece(map, copy)
