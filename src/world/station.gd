class_name Station
extends StaticBody3D
## Something in the hub to use with E. It opens one tab of the hero menu.

const REACH := 4.0
var tab := ""
var prompt := ""

static func create(model_name: String, opens: String, words: String) -> Station:
	var station := Station.new()
	station.tab = opens
	station.prompt = words
	var model: Node3D = load("res://assets/props/%s.glb" % model_name.validate_filename()).instantiate()
	Surfaces.dress(model)
	station.add_child(model)
	return station

func _ready() -> void:
	var box := BoxShape3D.new()
	box.size = Vector3(2.4, 2.4, 1.4)
	var shape := CollisionShape3D.new()
	shape.shape = box
	shape.position.y = 1.2
	add_child(shape)
	add_child(LightBeam.create(Palette.HIGHLIGHT, 12.0))

func is_near(fighter: Fighter) -> bool:
	return global_position.distance_to(fighter.global_position) < REACH
