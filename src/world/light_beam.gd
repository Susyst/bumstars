class_name LightBeam
extends MeshInstance3D
## A column of light that marks power cubes and loot from far away.

static var _materials := {}
static var _column: CylinderMesh

static func create(color: Color, height: float) -> LightBeam:
	if _column == null:
		_column = CylinderMesh.new()
		_column.top_radius = 0.28
		_column.bottom_radius = 0.34
		_column.height = 1.0
		_column.radial_segments = 12
		_column.cap_top = false
		_column.cap_bottom = false
	if not _materials.has(color):
		var material := ShaderMaterial.new()
		material.shader = preload("res://shaders/beam.gdshader")
		material.set_shader_parameter("color", color)
		_materials[color] = material
	var beam := LightBeam.new()
	beam.mesh = _column
	beam.material_override = _materials[color]
	beam.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	beam.scale.y = height
	beam.position.y = height * 0.5
	return beam
