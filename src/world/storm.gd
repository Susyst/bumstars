class_name Storm
extends MeshInstance3D
## A closing wall of energy. Fighters outside it lose health, faster the later it gets.

const HEIGHT := 26.0
const TICK_SECONDS := 0.5
var arena: Arena
var radius := 1000.0
## Points of [seconds, radius]. The wall moves smoothly between them.
var schedule: Array = []
var _time := 0.0
var _tick_left := 0.0

static func create(in_arena: Arena, storm_schedule: Array) -> Storm:
	var storm := Storm.new()
	storm.arena = in_arena
	storm.schedule = storm_schedule
	return storm

func _ready() -> void:
	var cylinder := CylinderMesh.new()
	cylinder.top_radius = 1.0
	cylinder.bottom_radius = 1.0
	cylinder.height = 1.0
	cylinder.cap_top = false
	cylinder.cap_bottom = false
	mesh = cylinder
	var material := ShaderMaterial.new()
	material.shader = preload("res://shaders/storm.gdshader")
	material_override = material
	position.y = HEIGHT * 0.5 - 1.0

func _physics_process(delta: float) -> void:
	_time += delta
	radius = radius_at(_time)
	scale = Vector3(maxf(radius, 0.1), HEIGHT, maxf(radius, 0.1))
	_tick_left -= delta
	if _tick_left <= 0.0:
		_tick_left = TICK_SECONDS
		_hurt_everyone_outside()

func radius_at(time: float) -> float:
	for i in range(1, schedule.size()):
		var start: Array = schedule[i - 1]
		var end: Array = schedule[i]
		if time < end[0]:
			return lerpf(start[1], end[1], (time - start[0]) / (end[0] - start[0]))
	return schedule[-1][1]

func _hurt_everyone_outside() -> void:
	var damage := (4.0 + _time * 0.06) * TICK_SECONDS
	for fighter in arena.living():
		if Vector2(fighter.global_position.x, fighter.global_position.z).length() > radius:
			fighter.take_hit(Hit.new(damage, null, fighter.chest_position()))
