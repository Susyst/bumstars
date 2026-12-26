class_name BotController
extends FighterController
## Plays like a person: collects cubes, breaks crates, fights, dodges and stays out of the storm.

const SIGHT := 21.0
const DECIDE_SECONDS := 0.35
const AIM_ERROR := 1.3
## Share of the time a bot forgets to shoot, so that being outnumbered is survivable.
const HESITATION := 0.35
var _navigator := Navigator.new()
var _enemy: Fighter
var _goal := Vector3.ZERO
var _crate: Crate
var _decide_left := 0.0
var _strafe := 1.0
var _hesitates := false
var _aim_wobble := Vector3.ZERO

func think(command: FighterCommand, delta: float) -> void:
	_decide_left -= delta
	if _decide_left <= 0.0:
		_decide_left = DECIDE_SECONDS * randf_range(0.7, 1.3)
		_decide()
	command.attack = false
	command.move = Vector3.ZERO
	if _enemy and is_instance_valid(_enemy) and _enemy.is_alive():
		_fight(command, delta)
	else:
		_travel(command, delta)
	if _navigator.is_stuck() and command.move != Vector3.ZERO:
		command.jump = true

func _decide() -> void:
	var arena := fighter.arena
	_enemy = arena.nearest_enemy(fighter, SIGHT)
	_crate = null
	_hesitates = randf() < HESITATION
	if randf() < 0.3:
		_strafe = -_strafe
	_aim_wobble = Vector3(randfn(0, AIM_ERROR), randfn(0, AIM_ERROR * 0.3), randfn(0, AIM_ERROR))
	var cube := arena.nearest_cube(fighter.global_position, 14.0)
	if cube:
		_goal = cube.global_position
		return
	_crate = arena.nearest_crate(fighter.global_position, 30.0)
	if _crate:
		_goal = _crate.global_position
	elif _enemy == null:
		var far_enemy := arena.nearest_enemy(fighter, 1000.0)
		_goal = far_enemy.global_position if far_enemy else arena.mode.rally_point(fighter)

func _fight(command: FighterCommand, delta: float) -> void:
	var offset := _enemy.global_position - fighter.global_position
	var distance := offset.length()
	var wanted := fighter.data.weapon.preferred_range
	var lead := _enemy.velocity * (distance / maxf(fighter.data.weapon.projectile_speed, 1.0)) if fighter.weapon is RangedWeapon else Vector3.ZERO
	command.aim_point = _enemy.chest_position() + lead + _aim_wobble * minf(distance / 12.0, 1.0)
	var clear := fighter.arena.can_see(fighter, _enemy)
	if distance > wanted or not clear:
		command.move = _navigator.direction_to(_enemy.global_position, fighter, delta)
	else:
		var side := offset.normalized().cross(Vector3.UP) * _strafe
		command.move = (side * 0.8 - offset.normalized() * (0.7 if distance < wanted * 0.6 else 0.0)).limit_length(1.0)
	command.attack = clear and not _hesitates and distance < wanted * 1.25
	if fighter.super_ability and fighter.super_ability.is_ready() and clear and distance < maxf(wanted, 5.0):
		command.use_super = true
	if _enemy.weapon.is_attacking() and distance < 5.0 and randf() < delta * 1.1:
		command.dodge = true
	_avoid_storm(command, delta)

func _travel(command: FighterCommand, delta: float) -> void:
	var distance := fighter.global_position.distance_to(_goal)
	if _crate and is_instance_valid(_crate) and distance < maxf(fighter.data.weapon.preferred_range, 2.6):
		command.aim_point = _crate.global_position + Vector3.UP * 0.8
		command.attack = true
	elif distance > 1.0:
		command.move = _navigator.direction_to(_goal, fighter, delta)
		command.aim_point = fighter.chest_position() + command.move * 5.0
	_avoid_storm(command, delta)

func _avoid_storm(command: FighterCommand, delta: float) -> void:
	var flat := Vector2(fighter.global_position.x, fighter.global_position.z)
	if flat.length() > fighter.arena.safe_radius() - 1.5:
		command.move = _navigator.direction_to(Vector3.ZERO, fighter, delta)
