class_name PowerCube
extends Node3D
## Floating power core that makes whoever touches it stronger for this match. data/cubes.json lists the kinds.

const GROUP := "power_cubes"
const REACH := 1.7
const BEAM_HEIGHT := 7.0
var arena: Arena
var kind := "power"
var _core: Node3D

static func drop(in_arena: Arena, at: Vector3, of_kind := "") -> void:
	var cube := PowerCube.new()
	cube.arena = in_arena
	cube.kind = of_kind if of_kind != "" else random_kind()
	cube.position = at
	in_arena.add_child(cube)

static func random_kind() -> String:
	var chances := {}
	for id: String in Tables.entries("cubes"):
		chances[id] = Tables.read("cubes")[id].weight
	return Tables.weighted(chances)

static func color_of(cube_kind: String) -> Color:
	return Color(String(Tables.read("cubes")[cube_kind].color))

## The model alone, for rehearsing.
static func model_of(cube_kind: String) -> Node3D:
	var model: Node3D = load("res://assets/props/core_%s.glb" % cube_kind).instantiate()
	Surfaces.dress(model)
	return model

func _ready() -> void:
	add_to_group(GROUP)
	_core = model_of(kind)
	_core.position.y = 1.0
	add_child(_core)
	add_child(LightBeam.create(color_of(kind), BEAM_HEIGHT))

func _physics_process(delta: float) -> void:
	_core.rotate_y(delta * 2.5)
	for fighter in arena.living():
		if fighter.team != GameMode.MONSTERS and fighter.global_position.distance_to(global_position) < REACH:
			fighter.collect_cube(kind)
			arena.effects.sound("cube", global_position)
			arena.effects.floating_text(global_position + Vector3.UP, "+" + String(Tables.read("cubes")[kind].name), color_of(kind), 44)
			queue_free()
			return
