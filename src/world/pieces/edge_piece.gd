class_name EdgePiece
extends MapPiece
## An unseen wall that keeps everyone on the map: a circle with "radius".

const SIDES := 48
const HEIGHT := 30.0

func build() -> void:
	var radius := number("radius", 30.0)
	var faces := PackedVector3Array()
	for side in SIDES:
		var a := Vector3.RIGHT.rotated(Vector3.UP, TAU * side / SIDES) * radius + Vector3.DOWN * 5.0
		var b := Vector3.RIGHT.rotated(Vector3.UP, TAU * (side + 1) / SIDES) * radius + Vector3.DOWN * 5.0
		var up := Vector3.UP * HEIGHT
		faces.append_array([a, b, b + up, a, b + up, a + up])
	map.add_child(MeshBuilder.solid_body(faces))
