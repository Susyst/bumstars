class_name SpinAttack
extends SuperAbility
## Spins for a while, hitting everyone nearby several times.

const TURNS := 6
const SECONDS_PER_TURN := 0.32
const RADIUS := 3.8
const DAMAGE := 17.0

func _perform() -> void:
	used.emit("two_handed_horizontal_swing", TURNS * SECONDS_PER_TURN)
	wielder.visual.spin(TURNS, TURNS * SECONDS_PER_TURN)
	wielder.boost_speed(1.45, TURNS * SECONDS_PER_TURN)
	for i in TURNS:
		if not await _still_alive_after(SECONDS_PER_TURN):
			return
		var center := wielder.chest_position()
		wielder.arena.effects.sound("swing", center)
		wielder.arena.effects.play("wind01", wielder.global_position, 0.6, 1.0)
		for target in wielder.arena.hittables_near(center, RADIUS, wielder):
			var push: Vector3 = (target.global_position - wielder.global_position).normalized() * 3.0
			target.take_hit(Hit.new(DAMAGE * wielder.damage_multiplier(), wielder, target.global_position + Vector3.UP, push))
