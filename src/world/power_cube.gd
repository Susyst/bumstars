class_name PowerCube
extends Node3D
## Floating power core that makes whoever touches it tougher and stronger.

const GROUP := "power_cubes"
const REACH := 1.7
const COLOR := Palette.HIGHLIGHT
var arena: Arena
var _core: Node3D = preload("res://assets/props/power_core.glb").instantiate()

static func drop(in_arena: Arena, at: Vector3) -> void:
	var cube := PowerCube.new()
	cube.arena = in_arena
	cube.position = at
	in_arena.add_child(cube)

func _ready() -> void:
	add_to_group(GROUP)
	_core.position.y = 1.0
	Surfaces.dress(_core)
	add_child(_core)

func _physics_process(delta: float) -> void:
	_core.rotate_y(delta * 2.5)
	for fighter in arena.living():
		if fighter.data.super_script and fighter.team != GameMode.MONSTERS and fighter.global_position.distance_to(global_position) < REACH:
			fighter.collect_cube()
			arena.effects.sound("cube", global_position)
			arena.effects.floating_text(global_position + Vector3.UP, "+POWER", COLOR, 44)
			queue_free()
			return
