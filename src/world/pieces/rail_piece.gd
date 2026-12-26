class_name RailPiece
extends MapPiece
## A railing along "points": [[x, z], ...], measured from "position". "height" makes it a fence.

const POST_GAP := 2.2

func build() -> void:
	var height := number("height", 1.05)
	var builder := MeshBuilder.new()
	var root := Node3D.new()
	var points: Array = spec.points.map(func(point: Array) -> Vector3: return Vector3(point[0], 0, point[1]))
	for i in points.size() - 1:
		_section(root, builder, points[i], points[i + 1], height)
	root.add_child(builder.finish(Surfaces.painted(), false))
	place(root, true)

func _section(root: Node3D, builder: MeshBuilder, from: Vector3, to: Vector3, height: float) -> void:
	var posts := maxi(1, roundi(from.distance_to(to) / POST_GAP))
	builder.use_paint(text("post", "white"))
	for i in posts + 1:
		builder.box(from.lerp(to, float(i) / posts) + Vector3.UP * height * 0.5, Vector3(0.16, height, 0.16))
	builder.use_paint(text("paint", "orange"))
	for level: float in [0.45, 1.0]:
		_bar(builder, from + Vector3.UP * height * level, to + Vector3.UP * height * level)
	var wall := PropPiece.collision_box(Vector3(0.25, height, from.distance_to(to)))
	wall.position = (from + to) * 0.5
	wall.rotation.y = atan2(to.x - from.x, to.z - from.z)
	root.add_child(wall)

func _bar(builder: MeshBuilder, from: Vector3, to: Vector3) -> void:
	var side := (to - from).normalized().cross(Vector3.UP) * 0.07
	var up := Vector3.UP * 0.07
	var corners := [side + up, side - up, -side - up, -side + up]
	for i in 4:
		var a: Vector3 = corners[i]
		var b: Vector3 = corners[(i + 1) % 4]
		builder.quad(from + a, from + b, to + b, to + a)
