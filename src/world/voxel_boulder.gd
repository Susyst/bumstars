class_name VoxelBoulder
extends Boulder
## Diggable version: breaks apart exactly where you hit it.
## Voxel Tools stores it as signed-distance voxels and turns them back into a mesh after every hit.

const GRID := 26
const CELL := 0.5
const FLOOR_CELLS := 4.0      # how much of the rock sits under the ground
const BITE := 1.0
const SOLID_BORDER := 3       # voxels at the edge that must stay empty, or the mesh has holes

var _buffer := VoxelBuffer.new()
var _mesher := VoxelMesherTransvoxel.new()
var _tool: VoxelTool
var _mesh := MeshInstance3D.new()
var _shape := CollisionShape3D.new()

func _ready() -> void:
	_fill_with_rock()
	_tool = _buffer.get_voxel_tool()
	_tool.channel = VoxelBuffer.CHANNEL_SDF
	_tool.mode = VoxelTool.MODE_REMOVE
	_mesh.material_override = Surfaces.paint("concrete_dark")
	_mesh.scale = Vector3.ONE * CELL
	_mesh.position = _to_local(Vector3.ONE * _mesher.get_minimum_padding())
	add_child(_mesh)
	add_child(_shape)
	_rebuild_mesh()

func take_hit(hit: Hit) -> void:
	super.take_hit(hit)
	carve(hit.point, BITE * clampf(hit.damage / 24.0, 0.7, 2.2))

func carve(world_point: Vector3, radius: float) -> void:
	_tool.do_sphere(_to_voxel(to_local(world_point)), radius / CELL)
	_rebuild_mesh()

func _fill_with_rock() -> void:
	var noise := FastNoiseLite.new()
	noise.seed = noise_seed
	noise.frequency = 0.17
	_buffer.create(GRID, GRID, GRID)
	for x in GRID:
		for y in GRID:
			for z in GRID:
				var point := _to_local(Vector3(x, y, z))
				var distance := point.length() - RADIUS + noise.get_noise_3dv(point * 2.2) * 2.0
				var border := mini(mini(x, mini(y, z)), GRID - 1 - maxi(x, maxi(y, z)))
				_buffer.set_voxel_f(1.0 if border < SOLID_BORDER else clampf(distance, -1.0, 1.0), x, y, z, VoxelBuffer.CHANNEL_SDF)

func _rebuild_mesh() -> void:
	var mesh := _mesher.build_mesh(_buffer, [])
	_mesh.mesh = mesh
	if mesh == null or mesh.get_surface_count() == 0:
		_shape.shape = null
		return
	var faces := mesh.get_faces()
	for i in faces.size():
		faces[i] = _mesh.transform * faces[i]
	var shape := ConcavePolygonShape3D.new()
	shape.backface_collision = true
	shape.set_faces(faces)
	_shape.set_deferred("shape", shape)

func _to_local(voxel: Vector3) -> Vector3:
	return (voxel - Vector3(GRID * 0.5, FLOOR_CELLS, GRID * 0.5)) * CELL

func _to_voxel(point: Vector3) -> Vector3:
	return point / CELL + Vector3(GRID * 0.5, FLOOR_CELLS, GRID * 0.5)
