class_name OrbitalStrike
extends SuperAbility
## Calls a beam down from orbit where the wielder is aiming, after a short warning.

const DELAY := 0.7
const RADIUS := 5.0
const DAMAGE := 58.0
const MAX_RANGE := 26.0

func _perform() -> void:
	used.emit("rifle_reload", 0.9)
	var origin := wielder.global_position
	var target := origin + (wielder.command.aim_point - origin).limit_length(MAX_RANGE)
	target = wielder.arena.ground_below(target + Vector3.UP * 3.0)
	wielder.arena.effects.warning_ring(target, RADIUS, DELAY, wielder.accent)
	if await _still_alive_after(DELAY):
		wielder.arena.effects.play("lightning01", target, 1.3, 2.5)
		wielder.arena.explode(target, RADIUS, DAMAGE * wielder.damage_multiplier(), wielder, 8.0)
