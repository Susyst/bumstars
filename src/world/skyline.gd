class_name Skyline
extends RefCounted
## Collects towers into one mesh. The facade shader draws their windows, so even a whole city is cheap.

const CORNERS: Array[Vector2] = [Vector2(-0.5, 0.5), Vector2(0.5, 0.5), Vector2(0.5, -0.5), Vector2(-0.5, -0.5)]
## How the windows look: separate ones, long bands, or a glass wall.
const STYLES := {"windows": 0.0, "bands": 0.6, "glass": 1.0}
var _surface := SurfaceTool.new()

func _init() -> void:
	_surface.begin(Mesh.PRIMITIVE_TRIANGLES)

## ground is the middle of the tower's foot. yaw is in radians.
func add_tower(ground: Vector3, size: Vector3, paint_name: String, style := "windows", yaw := 0.0) -> void:
	var color := Color(Surfaces.color(paint_name), STYLES.get(style, 0.0))
	var turn := Basis(Vector3.UP, yaw)
	var along := absf(ground.x * 0.37 + ground.z * 0.73)
	_surface.set_color(color)
	_surface.set_uv2(Vector2(fposmod(along, 10.0), size.y))
	for side in 4:
		var a := _corner(side, size)
		var b := _corner((side + 1) % 4, size)
		var width := a.distance_to(b)
		var up := Vector3.UP * size.y
		var normal := turn * (b - a).cross(up).normalized() * -1.0
		for point: Array in [[a, 0.0, 0.0], [b + up, width, size.y], [b, width, 0.0], [a, 0.0, 0.0], [a + up, 0.0, size.y], [b + up, width, size.y]]:
			_surface.set_normal(-normal)
			_surface.set_uv(Vector2(point[1], point[2]))
			_surface.add_vertex(ground + turn * point[0])
	for i: int in [0, 2, 1, 0, 3, 2]:
		_surface.set_normal(Vector3.UP)
		_surface.set_uv(Vector2.ZERO)
		_surface.add_vertex(ground + turn * (_corner(i, size) + Vector3.UP * size.y))

func finish() -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = _surface.commit()
	node.material_override = Surfaces.facade()
	return node

func _corner(index: int, size: Vector3) -> Vector3:
	return Vector3(CORNERS[index].x * size.x, 0, CORNERS[index].y * size.z)
