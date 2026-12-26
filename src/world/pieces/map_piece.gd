class_name MapPiece
extends RefCounted
## Base class for things a map file can contain. Reads its settings from spec and adds nodes to map.

var map: GameMap
var spec: Dictionary

func build() -> void:
	pass

func position() -> Vector3:
	return vector("position", Vector3.ZERO)

func yaw() -> float:
	return deg_to_rad(number("yaw", 0.0))

func number(key: String, fallback: float) -> float:
	return float(spec.get(key, fallback))

func text(key: String, fallback := "") -> String:
	return String(spec.get(key, fallback))

func vector(key: String, fallback: Vector3) -> Vector3:
	var value: Variant = spec.get(key)
	return Vector3(value[0], value[1], value[2]) if value is Array and value.size() == 3 else fallback

func color(fallback := Palette.TEXT) -> Color:
	return Color.from_string(text("color"), fallback)

func place(node: Node3D, solid := false) -> void:
	node.position = position()
	node.rotation.y = yaw()
	(map.solids if solid else map as Node3D).add_child(node)
