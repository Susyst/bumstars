class_name Weapon
extends Node
## Base class for weapons: handles timing, and subclasses decide what a strike does.

signal attack_started(animation: String, duration: float)

var data: WeaponData
var wielder: Fighter
var _cooldown := 0.0
var _windup_left := -1.0
var _combo := 0

static func create(weapon_data: WeaponData, owner_fighter: Fighter) -> Weapon:
	var weapon: Weapon = weapon_data.behaviour.new()
	weapon.data = weapon_data
	weapon.wielder = owner_fighter
	return weapon

func is_attacking() -> bool:
	return _cooldown > data.seconds_per_attack * 0.35

func tick(delta: float, wants_attack: bool) -> void:
	delta *= wielder.stats.factor("attack_speed")
	_cooldown -= delta
	if _windup_left >= 0.0:
		_windup_left -= delta
		if _windup_left < 0.0:
			_strike()
	elif wants_attack and _cooldown <= 0.0:
		_begin_attack()

func cancel() -> void:
	_windup_left = -1.0

func _begin_attack() -> void:
	_cooldown = data.seconds_per_attack
	_windup_left = data.windup
	attack_started.emit(data.animations[_combo % data.animations.size()], data.seconds_per_attack / wielder.stats.factor("attack_speed"))
	_combo += 1

func _strike() -> void:
	pass
