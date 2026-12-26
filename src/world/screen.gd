class_name Screen
extends Node3D
## A lit panel with words on it, for signs and video walls.

const PIXELS := 0.01

static func create(words: String, size: Vector2, paint_name: String) -> Screen:
	var screen := Screen.new()
	var panel := MeshInstance3D.new()
	var quad := QuadMesh.new()
	quad.size = size
	panel.mesh = quad
	panel.material_override = Surfaces.shining(Surfaces.color(paint_name))
	screen.add_child(panel)
	var label := Signs.create(words, Palette.TEXT if Surfaces.color(paint_name).get_luminance() < 0.55 else Palette.INK, Vector3(0, 0, 0.03), 96)
	label.billboard = BaseMaterial3D.BILLBOARD_DISABLED
	label.pixel_size = PIXELS
	# Shrink the words until they fit.
	var wanted := label.font.get_multiline_string_size(words, HORIZONTAL_ALIGNMENT_CENTER, -1, 96) * PIXELS
	label.pixel_size *= minf(size.x * 0.86 / wanted.x, size.y * 0.72 / wanted.y)
	screen.add_child(label)
	return screen
