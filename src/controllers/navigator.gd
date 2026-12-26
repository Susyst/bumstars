class_name Navigator
extends RefCounted
## Finds a walking direction to a goal on the map's navmesh (Godot bakes it with Recast).

const REPATH_SECONDS := 0.45
var _path := PackedVector3Array()
var _index := 0
var _repath_left := 0.0
var _stuck_time := 0.0
var _last_position := Vector3.ZERO

func direction_to(goal: Vector3, body: Node3D, delta: float) -> Vector3:
	var here := body.global_position
	_repath_left -= delta
	if _repath_left <= 0.0:
		_repath_left = REPATH_SECONDS
		_path = NavigationServer3D.map_get_path(body.get_world_3d().navigation_map, here, goal, true)
		_index = 0
	while _index < _path.size() and _flat(_path[_index] - here).length() < 0.8:
		_index += 1
	_stuck_time = _stuck_time + delta if here.distance_to(_last_position) < 1.0 * delta else 0.0
	_last_position = here
	var next := _path[_index] if _index < _path.size() else goal
	return _flat(next - here).normalized()

func is_stuck() -> bool:
	return _stuck_time > 0.5

func _flat(v: Vector3) -> Vector3:
	return Vector3(v.x, 0, v.z)
