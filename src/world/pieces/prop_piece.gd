class_name PropPiece
extends MapPiece
## A model from assets/props. "solid": [x, y, z] gives it a collision box, "size" scales it.

func build() -> void:
	var root := Node3D.new()
	var model: Node3D = load("res://assets/props/%s.glb" % text("model").validate_filename()).instantiate()
	model.scale = Vector3.ONE * number("size", 1.0)
	Surfaces.dress(model)
	root.add_child(model)
	if spec.has("solid"):
		root.add_child(collision_box(vector("solid", Vector3.ONE)))
	place(root, spec.has("solid"))

## A solid box that stands on the ground.
static func collision_box(size: Vector3) -> StaticBody3D:
	var box := BoxShape3D.new()
	box.size = size
	var shape := CollisionShape3D.new()
	shape.shape = box
	shape.position.y = size.y * 0.5
	var body := StaticBody3D.new()
	body.add_child(shape)
	return body
