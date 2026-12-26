class_name WaterPiece
extends MapPiece
## Cartoon water, as a disc with "radius". It's only for looks: the map's fall_height decides when a fall is deadly.

static var _materials := {}

func build() -> void:
	var paint := text("paint", "blue")
	if not _materials.has(paint):
		var material := ShaderMaterial.new()
		material.shader = preload("res://shaders/water.gdshader")
		material.set_shader_parameter("color", Surfaces.color(paint))
		_materials[paint] = material
	var builder := MeshBuilder.new()
	builder.disc(Vector3.ZERO, 0.0, number("radius", 100.0), 72)
	var surface := builder.finish(_materials[paint], false)
	surface.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	place(surface)
