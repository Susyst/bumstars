class_name LootDrop
extends Node3D
## Gear lying on the ground. Only the player can pick it up.

const REACH := 1.9
var arena: Arena
var item: GearItem
var _box: Node3D

static func drop(in_arena: Arena, at: Vector3, found: GearItem) -> void:
	var loot := LootDrop.new()
	loot.arena = in_arena
	loot.item = found
	loot.position = at
	in_arena.add_child(loot)

func _ready() -> void:
	_box = load("res://assets/props/loot_box.glb").instantiate()
	Surfaces.dress(_box)
	add_child(_box)
	add_child(LightBeam.create(item.color(), 9.0))
	add_child(Signs.create(item.title(), item.color(), Vector3.UP * 1.5, 48))

func _physics_process(delta: float) -> void:
	_box.rotate_y(delta * 1.2)
	var player := arena.player
	if is_instance_valid(player) and player.is_alive() and player.global_position.distance_to(global_position) < REACH:
		arena.mode.find_item(item)
		arena.effects.sound("pickup", global_position)
		queue_free()
