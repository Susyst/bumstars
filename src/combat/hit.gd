class_name Hit
extends RefCounted
## One hit on something. Anything hittable has a take_hit(hit: Hit) method.

var damage := 0.0
var source: Fighter
var knockback := Vector3.ZERO
var point := Vector3.ZERO

func _init(p_damage: float, p_source: Fighter, p_point: Vector3, p_knockback := Vector3.ZERO) -> void:
	damage = p_damage
	source = p_source
	point = p_point
	knockback = p_knockback
