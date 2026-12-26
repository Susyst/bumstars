class_name RangedWeapon
extends Weapon
## Any bow. Shoots a projectile at the wielder's aim point.

func _strike() -> void:
	fire(wielder.aim_direction())

func fire(direction: Vector3) -> void:
	var origin := wielder.chest_position() + direction * 0.8
	wielder.arena.effects.sound("cast" if data.splash_radius > 0.0 else "shoot", origin)
	wielder.arena.add_child(Projectile.create(data, wielder, origin, direction))
