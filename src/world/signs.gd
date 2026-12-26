class_name Signs
extends RefCounted
## Text that stands in the world.

static func create(text: String, color: Color, at: Vector3, size := 90) -> Label3D:
	var label := Label3D.new()
	label.text = text
	label.font = Effects.FONT
	label.font_size = size
	label.outline_size = 0
	label.pixel_size = 0.007
	label.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	label.modulate = color
	label.position = at
	return label
