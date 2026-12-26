class_name DeckPiece
extends MapPiece
## A raised place to stand on. "position" is the middle of its top. "size": [x, z] or "radius", and "height" is how far it
## reaches down. "paint" colours the floor, "side" the walls and "trim" the edge.

const LIP := 0.35

func build() -> void:
	var height := number("height", 3.0)
	var top := Surfaces.tiled(text("paint", "concrete"), number("tile", 2.0), text("line", "concrete_dark"))
	var root := Node3D.new()
	if spec.has("radius"):
		_round(root, number("radius", 6.0), height, top)
	else:
		_square(root, Vector2(spec.size[0], spec.size[1]), height, top)
	place(root, true)

func _round(root: Node3D, radius: float, height: float, top: Material) -> void:
	var walls := MeshBuilder.new()
	walls.use_paint(text("side", "white"))
	walls.arc(_outline(0.0, radius, -0.05, -height), 0.0, TAU, 48)
	walls.use_paint(text("trim", "orange"))
	walls.arc(_outline(radius - LIP, radius + 0.12, 0.03, -0.4), 0.0, TAU, 48)
	root.add_child(walls.finish(Surfaces.painted_scenery(), true))
	var surface := MeshBuilder.new()
	surface.disc(Vector3.ZERO, 0.0, radius - LIP)
	root.add_child(surface.finish(top, false))

func _outline(inner: float, outer: float, high: float, low: float) -> PackedVector2Array:
	return PackedVector2Array([Vector2(maxf(inner, 0.01), low), Vector2(maxf(inner, 0.01), high), Vector2(outer, high), Vector2(outer, low)])

func _square(root: Node3D, size: Vector2, height: float, top: Material) -> void:
	var walls := MeshBuilder.new()
	walls.use_paint(text("side", "white"))
	walls.box(Vector3(0, -height * 0.5 - 0.03, 0), Vector3(size.x, height, size.y))
	walls.use_paint(text("trim", "orange"))
	for side: float in [-1.0, 1.0]:
		walls.box(Vector3(side * (size.x - LIP) * 0.5, -0.19, 0), Vector3(LIP + 0.2, 0.44, size.y + 0.2))
		walls.box(Vector3(0, -0.19, side * (size.y - LIP) * 0.5), Vector3(size.x, 0.44, LIP + 0.2))
	root.add_child(walls.finish(Surfaces.painted_scenery(), false))
	var surface := MeshBuilder.new()
	surface.box(Vector3(0, -0.1, 0), Vector3(size.x - LIP * 2.0, 0.2, size.y - LIP * 2.0))
	root.add_child(surface.finish(top, false))
	var body := PropPiece.collision_box(Vector3(size.x, height, size.y))
	body.position.y = -height
	root.add_child(body)
