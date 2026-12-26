class_name BuildingPiece
extends MapPiece
## A tower with shop windows, ledges and something on its roof.
## "size": [width, height, depth], "paint", "trim", "windows": windows, bands or glass, "roof": a prop, "sign": words.

const LEDGE := 0.35

func build() -> void:
	var size := vector("size", Vector3(12, 20, 10))
	var root := Node3D.new()
	var tower := Skyline.new()
	tower.add_tower(Vector3.ZERO, size, text("paint", "concrete"), text("windows", "windows"))
	root.add_child(tower.finish())
	root.add_child(_details(size))
	root.add_child(PropPiece.collision_box(size))
	if spec.has("roof"):
		var prop: Node3D = load("res://assets/props/%s.glb" % text("roof").validate_filename()).instantiate()
		Surfaces.cover(prop, Surfaces.painted_scenery())
		prop.position.y = size.y
		prop.scale = Vector3.ONE * 1.4
		root.add_child(prop)
	if spec.has("sign"):
		var board := Screen.create(text("sign"), Vector2(size.x * 0.62, 2.0), text("sign_paint", "pink"))
		board.position = Vector3(0, 6.1, size.z * 0.5 + 0.45)
		root.add_child(board)
	place(root, true)

func _details(size: Vector3) -> MeshInstance3D:
	var builder := MeshBuilder.new()
	builder.use_paint(text("trim", "white"))
	# An awning above the shops, a rim around the roof and corner strips.
	builder.box(Vector3(0, 4.5, 0), Vector3(size.x + 1.4, 0.4, size.z + 1.4))
	builder.box(Vector3(0, size.y - 0.3, 0), Vector3(size.x + LEDGE * 2, 0.6, size.z + LEDGE * 2))
	builder.use_paint("light_grey")
	builder.box(Vector3(0, size.y + 0.02, 0), Vector3(size.x - 0.4, 0.1, size.z - 0.4))
	builder.use_paint("grey")
	builder.box(Vector3(0, 0.2, 0), Vector3(size.x + 0.3, 0.5, size.z + 0.3))
	if spec.has("sign"):
		builder.use_paint("ink")
		builder.box(Vector3(0, 6.1, size.z * 0.5 + 0.2), Vector3(size.x * 0.62 + 0.4, 2.4, 0.4))
	return builder.finish(Surfaces.painted_scenery(), false)
