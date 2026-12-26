class_name FloorPiece
extends MapPiece
## A tiled floor. "size": [x, z] makes a rectangle, "radius" a disc. "paint", "line" and "border" name its colours.

const THICKNESS := 1.2
const BORDER := 0.7

func build() -> void:
	var tiled := Surfaces.tiled(text("paint", "concrete"), number("tile", 2.0), text("line", "concrete_dark"))
	var radius := number("radius", 0.0)
	if radius > 0.0:
		_add_slab(PackedVector2Array([Vector2(0.01, 0), Vector2(radius, 0), Vector2(radius, -THICKNESS), Vector2(0.01, -THICKNESS)]), tiled)
		if spec.has("border"):
			_add_border(radius)
	else:
		_add_rectangle(tiled)

func _add_slab(outline: PackedVector2Array, material: Material) -> void:
	var builder := MeshBuilder.new()
	builder.arc(outline, 0.0, TAU, 72)
	place(builder.finish(material, true), true)

func _add_border(radius: float) -> void:
	var builder := MeshBuilder.new()
	builder.use_paint(text("border"))
	builder.arc(PackedVector2Array([Vector2(radius - BORDER, 0.03), Vector2(radius + 0.1, 0.03), Vector2(radius + 0.1, -0.6), Vector2(radius - BORDER, -0.6)]), 0.0, TAU, 72)
	place(builder.finish(Surfaces.painted_scenery(), false))

func _add_rectangle(material: Material) -> void:
	var size: Array = spec.get("size", [10, 10])
	var box := Vector3(size[0], THICKNESS, size[1])
	var builder := MeshBuilder.new()
	builder.box(Vector3.DOWN * THICKNESS * 0.5, box)
	place(builder.finish(material, true), true)
