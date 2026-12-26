class_name StripePiece
extends MapPiece
## Paint on the ground. "size": [x, z] with "dashes" makes road markings, "radius" with "width" a circle.

const LIFT := 0.02

func build() -> void:
	var builder := MeshBuilder.new()
	builder.use_paint(text("paint", "white"))
	if spec.has("radius"):
		var radius := number("radius", 5.0)
		builder.disc(Vector3.UP * LIFT, radius - number("width", 0.4), radius)
	else:
		var size: Array = spec.get("size", [1, 1])
		var dashes := int(number("dashes", 1))
		var step := float(size[1]) / dashes
		for i in dashes:
			var middle := (i + 0.5) * step - float(size[1]) * 0.5
			builder.box(Vector3(0, 0, middle), Vector3(size[0], LIFT * 2.0, step * (0.55 if dashes > 1 else 1.0)))
	var node := builder.finish(Surfaces.painted_scenery(), false)
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	place(node)
