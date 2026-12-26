class_name LooseCratesPiece
extends MapPiece
## A stack of light crates that Jolt sends flying when someone runs through or blows them up.

const SIZE := 0.8

func build() -> void:
	var rows := int(number("rows", 3))
	for row in rows:
		for i in rows - row:
			var offset := Vector3((i - (rows - row - 1) * 0.5) * SIZE * 1.08, (row + 0.5) * SIZE + 0.02, 0)
			_add_crate(position() + offset.rotated(Vector3.UP, yaw()))

func _add_crate(at: Vector3) -> void:
	var model: Node3D = load("res://assets/props/cargo_box.glb").instantiate()
	Surfaces.dress(model)
	model.position.y = -SIZE * 0.5
	var box_shape := BoxShape3D.new()
	box_shape.size = Vector3.ONE * SIZE
	var shape := CollisionShape3D.new()
	shape.shape = box_shape
	var body := RigidBody3D.new()
	body.collision_layer = Layers.LOOSE
	body.collision_mask = Layers.WORLD | Layers.LOOSE
	body.mass = 3.0
	body.position = at
	body.rotation.y = yaw()
	body.add_child(model)
	body.add_child(shape)
	map.add_child(body)
