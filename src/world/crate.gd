class_name Crate
extends StaticBody3D
## Supply crate that breaks open and drops a power core.

const GROUP := "crates"
const SIZE := 1.5
var _health := Health.new()

func _ready() -> void:
	add_to_group(GROUP)
	collision_layer = Layers.WORLD | Layers.BREAKABLE
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3.ONE * SIZE
	shape.shape = box
	shape.position.y = SIZE * 0.5
	add_child(shape)
	var model: Node3D = load("res://assets/props/supply_crate.glb").instantiate()
	Surfaces.dress(model)
	add_child(model)
	_health.setup(55.0)
	_health.emptied.connect(_break)
	add_child(_health)

func take_hit(hit: Hit) -> void:
	_effects().sound("chop", hit.point)
	_effects().shatter(hit.point, "white", 2, 4.0)
	_health.damage(hit.damage)

func _break() -> void:
	_effects().shatter(global_position, "blue", 12)
	_effects().sound("boom", global_position, -12.0)
	PowerCube.drop.call_deferred(_arena(), global_position)
	remove_from_group(GROUP)
	queue_free()

func _effects() -> Effects:
	return _arena().effects

func _arena() -> Arena:
	return Arena.containing(self)
