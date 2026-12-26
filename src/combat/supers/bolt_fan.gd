class_name BoltFan
extends SuperAbility
## Fires a wide fan of the wielder's own projectiles and grants a burst of speed.

const BOLTS := 9
const SPREAD_DEGREES := 50.0

func _perform() -> void:
	used.emit("rifle_fire", 0.5)
	wielder.boost_speed(1.35, 2.5)
	var ranged := wielder.weapon as RangedWeapon
	for i in BOLTS:
		var angle := deg_to_rad(lerpf(-SPREAD_DEGREES, SPREAD_DEGREES, i / float(BOLTS - 1)) * 0.5)
		ranged.fire(wielder.aim_direction().rotated(Vector3.UP, angle))
