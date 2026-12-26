class_name SolidBoulder
extends Boulder
## Browser version: looks the same but can't be dug into.

const SEGMENTS := 24

func _ready() -> void:
	var sphere := SphereMesh.new()
	sphere.radius = RADIUS
	sphere.height = RADIUS * 2.0
	sphere.radial_segments = SEGMENTS
	sphere.rings = SEGMENTS / 2
	var noise := FastNoiseLite.new()
	noise.seed = noise_seed
	noise.frequency = 0.17
	var builder := SurfaceTool.new()
	builder.begin(Mesh.PRIMITIVE_TRIANGLES)
	builder.set_smooth_group(-1)
	for point in sphere.get_faces():
		builder.add_vertex(point * (1.0 - noise.get_noise_3dv(point * 2.2) * 0.45))
	builder.generate_normals()
	var mesh := MeshInstance3D.new()
	mesh.mesh = builder.commit()
	mesh.material_override = Surfaces.paint("concrete_dark")
	add_child(mesh)
	var shape := CollisionShape3D.new()
	shape.shape = mesh.mesh.create_trimesh_shape()
	add_child(shape)
