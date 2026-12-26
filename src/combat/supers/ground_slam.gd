class_name GroundSlam
extends SuperAbility
## Slams the ground, hurting and launching everyone close by. Shows a warning ring first.

const WINDUP := 0.55
const RADIUS := 6.0
const DAMAGE := 45.0

func _perform() -> void:
	var radius := RADIUS * lerpf(1.0, wielder.data.model_scale, 0.6)
	used.emit("two_handed_overhead_slam", WINDUP * 1.9)
	wielder.arena.effects.warning_ring(wielder.global_position, radius, WINDUP, wielder.accent)
	if await _still_alive_after(WINDUP):
		wielder.arena.explode(wielder.global_position, radius, DAMAGE * wielder.damage_multiplier(), wielder, 12.0)
