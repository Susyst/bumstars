class_name MeleeWeapon
extends Weapon
## Hits everything in an arc in front of the wielder.

func _strike() -> void:
	var arena := wielder.arena
	var center := wielder.chest_position()
	var forward := wielder.aim_direction()
	arena.effects.sound("swing", center)
	var landed := false
	for target in arena.hittables_near(center, data.reach, wielder):
		var to_target: Vector3 = target.global_position - wielder.global_position
		to_target.y = 0.0
		var flat_forward := Vector3(forward.x, 0, forward.z).normalized()
		var close := to_target.length() < 1.2
		if not close and rad_to_deg(flat_forward.angle_to(to_target.normalized())) > data.arc_degrees * 0.5:
			continue
		var push := (to_target.normalized() if to_target.length() > 0.01 else flat_forward) * data.knockback
		var point := center + forward * minf(data.reach * 0.75, maxf(to_target.length() - 0.4, 0.5))
		target.take_hit(Hit.new(data.damage * wielder.damage_multiplier(), wielder, point, push))
		landed = true
	if landed:
		arena.effects.play("parts_hit01", center + forward * 1.6, 0.5, 1.5)
