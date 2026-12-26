class_name SuperAbility
extends Node
## Base class for a hero's super: fills up over time and by dealing damage, then fires once.

signal used(animation: String, duration: float)

const FULL := 100.0
const CHARGE_PER_DAMAGE := 0.55
var wielder: Fighter
var charge := 0.0

func is_ready() -> bool:
	return charge >= FULL

func add_charge(amount: float) -> void:
	charge = minf(charge + amount, FULL)

func tick(delta: float) -> void:
	add_charge(wielder.data.super_charge_per_second * wielder.stats.factor("super_charge") * delta)

func try_use() -> void:
	if not is_ready():
		return
	charge = 0.0
	wielder.arena.effects.sound("super", wielder.global_position)
	_perform()

## Supers grow with everything that makes normal hits stronger, and with their own bonus.
func super_damage(base: float) -> float:
	return base * wielder.damage_multiplier() * wielder.stats.factor("super_damage")

func _perform() -> void:
	pass

## Waits without breaking if the wielder dies or the area closes in the meantime.
func _still_alive_after(seconds: float) -> bool:
	await get_tree().create_timer(seconds, false, true).timeout
	return is_inside_tree() and wielder.is_alive()
