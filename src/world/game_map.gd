class_name GameMap
extends Node3D
## A loaded map. Pieces add their nodes and named points to it; modes read the points back.

var title := ""
var fall_height := -25.0
## How far from the middle people play.
var radius := 40.0
var pieces: Array = []
var solids := Node3D.new()   # anything in here blocks the navmesh
var noise := FastNoiseLite.new()
var _points := {}
var _ground_faces := PackedVector3Array()

func build() -> void:
	noise.frequency = 0.03
	noise.fractal_octaves = 3
	add_child(solids)
	for spec: Dictionary in pieces:
		MapLoader.build_piece(self, spec)
	_bake_navigation()

func add_point(group: String, point: Vector3) -> void:
	_points.get_or_add(group, []).append(point)

func points(group: String) -> Array:
	return _points.get(group, [])

## Finds nodes of one class on the map, for example Portal.
func find_all(type: Variant) -> Array:
	return (get_children() + solids.get_children()).filter(func(node: Node) -> bool: return is_instance_of(node, type))

func add_ground_faces(faces: PackedVector3Array) -> void:
	_ground_faces.append_array(faces)

func _bake_navigation() -> void:
	var settings := NavigationMesh.new()
	settings.geometry_parsed_geometry_type = NavigationMesh.PARSED_GEOMETRY_STATIC_COLLIDERS
	settings.cell_size = 0.35
	settings.cell_height = 0.25
	settings.agent_radius = 0.7
	settings.agent_height = 2.0
	settings.agent_max_climb = 0.5
	settings.agent_max_slope = 48.0
	var source := NavigationMeshSourceGeometryData3D.new()
	NavigationServer3D.parse_source_geometry_data(settings, source, solids)
	if not _ground_faces.is_empty():
		source.add_faces(_ground_faces, Transform3D.IDENTITY)
	NavigationServer3D.bake_from_source_geometry_data(settings, source)
	var navigation_map := get_world_3d().navigation_map
	NavigationServer3D.map_set_cell_size(navigation_map, settings.cell_size)
	NavigationServer3D.map_set_cell_height(navigation_map, settings.cell_height)
	var region := NavigationRegion3D.new()
	region.navigation_mesh = settings
	add_child(region)
