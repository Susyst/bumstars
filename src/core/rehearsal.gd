class_name Rehearsal
extends Node3D
## Shows every fighter and effect once behind the loading screen. The first time something is drawn, the graphics
## driver has to prepare it, which can take half a second. Better here than in the middle of a fight.

signal finished
const SECONDS := 0.7
const FRAMES := 14
var arena: Arena
var _frames := 0
var _time := 0.0

static func start(in_arena: Arena) -> Rehearsal:
	var rehearsal := Rehearsal.new()
	rehearsal.arena = in_arena
	in_arena.add_child(rehearsal)
	return rehearsal

func _ready() -> void:
	var view := arena.camera.global_transform
	global_position = view.origin - view.basis.z * 9.0
	for data in Roster.everyone():
		var visual := FighterVisual.create(data)
		add_child(visual)
		visual.flash()
		if data.weapon.projectile:
			add_child(Projectile.model_for(data.weapon))
	arena.effects.rehearse(global_position)

func _process(delta: float) -> void:
	_frames += 1
	_time += delta
	if _frames >= FRAMES and _time >= SECONDS:
		finished.emit()
		queue_free()
