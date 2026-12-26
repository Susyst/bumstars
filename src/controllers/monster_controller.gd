class_name MonsterController
extends FighterController
## Walks at the nearest enemy and swings. Simple on purpose, so heroes can read and dodge it.

var _navigator := Navigator.new()
var _target: Fighter
var _look_left := 0.0

func think(command: FighterCommand, delta: float) -> void:
	_look_left -= delta
	if _look_left <= 0.0 or not is_instance_valid(_target) or not _target.is_alive():
		_look_left = 0.8
		_target = fighter.arena.nearest_enemy(fighter, 1000.0)
	command.attack = false
	command.move = Vector3.ZERO
	if _target == null:
		_go_home(command, delta)
		return
	var distance := fighter.global_position.distance_to(_target.global_position)
	command.aim_point = _target.chest_position()
	var in_range := distance < fighter.data.weapon.preferred_range
	if in_range and fighter.arena.can_see(fighter, _target):
		command.attack = true
	elif not fighter.weapon.is_attacking():
		command.move = _navigator.direction_to(_target.global_position, fighter, delta)
	if fighter.super_ability and fighter.super_ability.is_ready() and distance < 7.0:
		command.use_super = true

func _go_home(command: FighterCommand, delta: float) -> void:
	var home := fighter.arena.mode.rally_point(fighter)
	if fighter.global_position.distance_to(home) > 6.0:
		command.move = _navigator.direction_to(home, fighter, delta) * 0.5
