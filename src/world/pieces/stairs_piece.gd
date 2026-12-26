class_name StairsPiece
extends MapPiece
## A straight staircase. "position" is the middle of its lowest edge and it climbs towards its back (-z).
## "size": [width, height, length]. "paint" and "trim" name its colours.

const STEP_HEIGHT := 0.26
const SIDE := 0.35

func build() -> void:
	var size := vector("size", Vector3(8, 3, 6))
	var root := Node3D.new()
	root.add_child(_steps(size))
	root.add_child(_slope(size))
	place(root, true)

func _steps(size: Vector3) -> MeshInstance3D:
	var builder := MeshBuilder.new()
	var count := maxi(1, roundi(size.y / STEP_HEIGHT))
	var depth := size.z / count
	for i in count:
		var height := size.y * (i + 1) / count
		var middle := -(i + 0.5) * depth
		builder.use_paint(text("paint", "white"))
		builder.box(Vector3(0, height * 0.5, middle), Vector3(size.x, height, depth))
		builder.use_paint(text("trim", "orange"))
		builder.box(Vector3(0, height - 0.03, middle + depth * 0.5), Vector3(size.x, 0.07, 0.09))
	for side: float in [-1.0, 1.0]:
		_side_wall(builder, side * (size.x + SIDE) * 0.5, size)
	return builder.finish(Surfaces.painted_scenery(), false)

func _side_wall(builder: MeshBuilder, x: float, size: Vector3) -> void:
	builder.use_paint(text("trim", "orange"))
	var a := x - SIDE * 0.5
	var b := x + SIDE * 0.5
	var low := 0.35
	var outline := [Vector2(0.15, 0), Vector2(0.15, low), Vector2(-size.z, size.y + low), Vector2(-size.z, 0)]
	for i in 4:
		var p: Vector2 = outline[i]
		var q: Vector2 = outline[(i + 1) % 4]
		builder.quad(Vector3(a, p.y, p.x), Vector3(a, q.y, q.x), Vector3(b, q.y, q.x), Vector3(b, p.y, p.x))
	builder.quad(Vector3(b, 0, 0.15), Vector3(b, low, 0.15), Vector3(b, size.y + low, -size.z), Vector3(b, 0, -size.z))
	builder.quad(Vector3(a, 0, -size.z), Vector3(a, size.y + low, -size.z), Vector3(a, low, 0.15), Vector3(a, 0, 0.15))

## Feet walk on a smooth slope, so nobody trips over the steps.
func _slope(size: Vector3) -> StaticBody3D:
	var half := size.x * 0.5 + SIDE
	var faces := PackedVector3Array()
	var corners := [Vector3(-half, 0, 0), Vector3(half, 0, 0), Vector3(half, size.y, -size.z), Vector3(-half, size.y, -size.z), Vector3(-half, 0, -size.z), Vector3(half, 0, -size.z)]
	for side: Array in [[0, 3, 2], [0, 2, 1], [0, 4, 3], [1, 2, 5], [3, 4, 5], [3, 5, 2]]:
		for corner: int in side:
			faces.append(corners[corner])
	return MeshBuilder.solid_body(faces)
