class_name ScreenPiece
extends MapPiece
## A freestanding video wall with "text" on both sides. It also works as cover.

func build() -> void:
	var root := Node3D.new()
	var frame: Node3D = load("res://assets/props/screen_wall.glb").instantiate()
	Surfaces.dress(frame)
	root.add_child(frame)
	for side: float in [1.0, -1.0]:
		var screen := Screen.create(text("text"), Vector2(4.0, 2.3), text("paint", "blue"))
		screen.position = Vector3(0, 2.3, 0.24 * side)
		screen.rotation.y = 0.0 if side > 0.0 else PI
		root.add_child(screen)
	root.add_child(PropPiece.collision_box(Vector3(4.6, 3.8, 0.9)))
	place(root, true)
