class_name Projectile
extends Node3D
## An arrow in flight. Falls with its own gravity and hits the first thing in its way.

const LIFETIME := 2.5
var data: WeaponData
var shooter: Fighter
var velocity := Vector3.ZERO
var _age := 0.0

static func create(weapon_data: WeaponData, from: Fighter, origin: Vector3, direction: Vector3) -> Projectile:
	var projectile := Projectile.new()
	projectile.data = weapon_data
	projectile.shooter = from
	projectile.velocity = direction * weapon_data.projectile_speed
	projectile.position = origin
	return projectile

static func model_for(weapon_data: WeaponData) -> Node3D:
	var model: Node3D = weapon_data.projectile.instantiate()
	Surfaces.cover(model, Surfaces.painted_scenery())
	return model

func _ready() -> void:
	add_child(model_for(data))
	look_at(global_position + velocity, Vector3.UP if absf(velocity.normalized().y) < 0.99 else Vector3.RIGHT)

func _physics_process(delta: float) -> void:
	_age += delta
	if _age > LIFETIME or not is_instance_valid(shooter):
		queue_free()
		return
	velocity.y -= data.gravity * delta
	var next := global_position + velocity * delta
	var found := shooter.arena.first_hit(global_position, next, shooter)
	if found:
		_impact(found.position, found.collider)
	else:
		global_position = next
		look_at(next + velocity, Vector3.UP if absf(velocity.normalized().y) < 0.99 else Vector3.RIGHT)

func _impact(point: Vector3, collider: Object) -> void:
	var arena := shooter.arena
	var damage := shooter.roll_damage(data.damage)
	if data.splash_radius > 0.0:
		arena.explode(point, data.splash_radius, damage, shooter, data.knockback)
	else:
		if collider.has_method("take_hit"):
			collider.take_hit(Hit.new(damage, shooter, point, velocity.normalized() * data.knockback))
		arena.effects.play("parts_hit01", point, 0.3, 1.5)
	queue_free()
