class_name MeshBuilder
extends RefCounted
## Builds painted shapes in code: boxes, curved walls and discs. Everything added to one builder becomes one mesh.

var _surface := SurfaceTool.new()
var _color := Color.WHITE

func _init() -> void:
	_surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	_surface.set_smooth_group(-1)

## Everything added after this gets the named paint.
func use_paint(paint_name: String) -> void:
	_color = Surfaces.color(paint_name)
	_color.a8 = Surfaces.surface(paint_name)

func triangle(a: Vector3, b: Vector3, c: Vector3) -> void:
	for point: Vector3 in [a, b, c]:
		_surface.set_color(_color)
		# The same as in glb.py: the place at rest, and 0.5 for neither hollow nor exposed.
		_surface.set_uv(Vector2(point.x, point.y))
		_surface.set_uv2(Vector2(point.z, 0.5))
		_surface.add_vertex(point)

func quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3) -> void:
	triangle(a, b, c)
	triangle(a, c, d)

func box(center: Vector3, size: Vector3) -> void:
	var faces := BoxMesh.new().get_faces()   # a cube of one metre
	for i in range(0, faces.size(), 3):
		triangle(center + faces[i] * size, center + faces[i + 1] * size, center + faces[i + 2] * size)

## A flat ring, or a disc when the inner radius is 0.
func disc(center: Vector3, inner: float, outer: float, sides := 64) -> void:
	for side in sides:
		var a := Vector3.RIGHT.rotated(Vector3.UP, TAU * side / sides)
		var b := Vector3.RIGHT.rotated(Vector3.UP, TAU * (side + 1) / sides)
		quad(center + a * inner, center + b * inner, center + b * outer, center + a * outer)

## Sweeps a 2D outline (distance from the middle, height) around the middle from one angle to another.
func arc(outline: PackedVector2Array, from_angle: float, to_angle: float, steps: int) -> void:
	for step in steps:
		var a := lerpf(from_angle, to_angle, float(step) / steps)
		var b := lerpf(from_angle, to_angle, float(step + 1) / steps)
		for i in outline.size():
			var p := outline[i]
			var q := outline[(i + 1) % outline.size()]
			quad(_around(p, a), _around(q, a), _around(q, b), _around(p, b))
	var cap := Geometry2D.triangulate_polygon(outline)
	for i in range(0, cap.size(), 3):
		triangle(_around(outline[cap[i]], from_angle), _around(outline[cap[i + 1]], from_angle), _around(outline[cap[i + 2]], from_angle))
		triangle(_around(outline[cap[i + 2]], to_angle), _around(outline[cap[i + 1]], to_angle), _around(outline[cap[i]], to_angle))

func finish(material: Material, solid: bool) -> MeshInstance3D:
	_surface.generate_normals()
	var node := MeshInstance3D.new()
	node.mesh = _surface.commit()
	node.material_override = material
	if solid:
		node.add_child(solid_body(node.mesh.get_faces()))
	return node

## A body that follows these triangles exactly.
static func solid_body(faces: PackedVector3Array) -> StaticBody3D:
	var shape := ConcavePolygonShape3D.new()
	shape.backface_collision = true
	shape.set_faces(faces)
	var collision := CollisionShape3D.new()
	collision.shape = shape
	var body := StaticBody3D.new()
	body.add_child(collision)
	return body

func _around(p: Vector2, angle: float) -> Vector3:
	return Vector3(cos(angle) * p.x, p.y, sin(angle) * p.x)
