class_name Fighter
extends CharacterBody3D
## Any hero or monster. Follows its FighterCommand and owns its health, weapon, super and visuals.

signal died(victim: Fighter, killer: Fighter)
signal took_damage(amount: float, source: Fighter)

const ACCELERATION := 55.0
const AIR_ACCELERATION := 18.0
const GRAVITY := 26.0
const JUMP_SPEED := 9.0
const DODGE_SPEED := 17.0
const DODGE_TIME := 0.24
const DODGE_COOLDOWN := 1.4
const CRITICAL_DAMAGE := 1.75
## Healing starts this long after the last hit.
const REST_BEFORE_HEALING := 3.0
const SECOND_WIND_HEALTH := 0.35

var data: FighterData
var arena: Arena
var display_name := ""
var team := 0
## The colour of this fighter's name tag and markers.
var accent := Color.WHITE
var controller: FighterController
var command := FighterCommand.new()
var health := Health.new()
var weapon: Weapon
var super_ability: SuperAbility
var visual: FighterVisual
## Gear, skills, cubes and twists together. Every fighter has its own copy.
var stats := FighterStats.new()
## Kind of cube to how many this fighter carries.
var cubes := {}
var kills := 0
var last_attacker: Fighter

var _knockback := Vector3.ZERO
var _dodge_left := 0.0
var _dodge_wait := 0.0
var _dodge_direction := Vector3.ZERO
var _speed_boost := 1.0
var _boost_left := 0.0
var _since_hit := 100.0
var _air_jumps_left := 0
var _second_winds_used := 0

static func create(fighter_data: FighterData, in_arena: Arena, on_team: int, color: Color) -> Fighter:
	var fighter := Fighter.new()
	fighter.data = fighter_data
	fighter.arena = in_arena
	fighter.team = on_team
	fighter.accent = color
	fighter.display_name = fighter_data.display_name
	fighter.stats = fighter_data.stats.copy()
	return fighter

func _ready() -> void:
	collision_layer = Layers.FIGHTERS
	collision_mask = Layers.WORLD | Layers.FIGHTERS
	floor_max_angle = deg_to_rad(52)
	floor_snap_length = 0.5
	_add_collision()
	health.setup(data.max_health * stats.factor("health"))
	health.emptied.connect(_die)
	add_child(health)
	visual = FighterVisual.create(data)
	add_child(visual)
	weapon = Weapon.create(data.weapon, self)
	weapon.attack_started.connect(visual.play_attack)
	add_child(weapon)
	if data.super_script:
		super_ability = data.super_script.new()
		super_ability.wielder = self
		super_ability.used.connect(visual.play_full_body)
		add_child(super_ability)

func _add_collision() -> void:
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.5 * data.model_scale
	capsule.height = 2.1 * data.model_scale
	var shape := CollisionShape3D.new()
	shape.shape = capsule
	shape.position.y = capsule.height * 0.5
	add_child(shape)

func set_controller(new_controller: FighterController) -> void:
	if controller:
		controller.queue_free()
	controller = new_controller
	controller.fighter = self
	add_child(controller)

func is_alive() -> bool:
	return health.current > 0.0

func is_dodging() -> bool:
	return _dodge_left > 0.0

func chest_position() -> Vector3:
	return global_position + Vector3.UP * 1.25 * data.model_scale

func aim_direction() -> Vector3:
	var direction := command.aim_point - chest_position()
	return direction.normalized() if direction.length() > 0.5 else visual.facing()

func damage_multiplier() -> float:
	return stats.factor("damage")

## The damage of one hit, which is sometimes critical.
func roll_damage(base: float) -> float:
	return base * damage_multiplier() * (CRITICAL_DAMAGE if randf() < stats.of("crit") else 1.0)

func cube_count() -> int:
	return cubes.values().reduce(func(sum: int, count: int) -> int: return sum + count, 0)

func boost_speed(multiplier: float, seconds: float) -> void:
	_speed_boost = multiplier
	_boost_left = seconds

func collect_cube(kind := "power") -> void:
	var info: Dictionary = Tables.read("cubes")[kind]
	cubes[kind] = cubes.get(kind, 0) + 1
	var strength := stats.factor("cube_power")
	stats.add(info.stats, strength)
	health.raise_maximum(data.max_health * info.stats.get("health", 0.0) * strength)
	health.heal(health.maximum * info.get("heal", 0.0))
	if super_ability:
		super_ability.add_charge(SuperAbility.FULL * info.get("super", 0.0))

func take_hit(hit: Hit) -> void:
	if not is_alive() or is_dodging():
		return
	if hit.source and hit.source != self and not arena.mode.can_hurt(hit.source, self):
		return
	if hit.source and hit.source != self:
		last_attacker = hit.source
		if hit.source.super_ability:
			hit.source.super_ability.add_charge(hit.damage * SuperAbility.CHARGE_PER_DAMAGE * hit.source.stats.factor("super_charge"))
	_knockback += hit.knockback / data.model_scale
	visual.flash()
	arena.effects.sound("hit", hit.point)
	var amount := hit.damage * stats.damage_taken()
	if hit.source and hit.source.is_alive():
		hit.source.health.heal(amount * hit.source.stats.of("life_steal"))
	_since_hit = 0.0
	took_damage.emit(amount, hit.source)
	if amount >= health.current and _use_second_wind():
		return
	health.damage(amount)

func _use_second_wind() -> bool:
	if _second_winds_used >= int(stats.of("second_wind")):
		return false
	_second_winds_used += 1
	health.heal(health.maximum * SECOND_WIND_HEALTH)
	arena.effects.floating_text(chest_position() + Vector3.UP, "SECOND WIND", Palette.PLAYER, 60)
	return true

func _physics_process(delta: float) -> void:
	if not is_alive():
		velocity = velocity.move_toward(Vector3(0, velocity.y - GRAVITY * delta, 0), 60.0 * delta)
		move_and_slide()
		return
	if controller:
		controller.think(command, delta)
	_boost_left -= delta
	_heal_slowly(delta)
	_start_dodge_or_jump(delta)
	_move(delta)
	if not is_dodging():
		weapon.tick(delta, command.attack)
	if super_ability:
		super_ability.tick(delta)
		if command.use_super:
			super_ability.try_use()
	command.clear_presses()
	_update_visual(delta)
	if global_position.y < arena.map.fall_height:
		health.damage(INF)

func _heal_slowly(delta: float) -> void:
	_since_hit += delta
	if _since_hit > REST_BEFORE_HEALING and stats.of("regen") > 0.0 and health.fraction() < 1.0:
		health.heal(health.maximum * stats.of("regen") * delta)

func _start_dodge_or_jump(delta: float) -> void:
	_dodge_left -= delta
	_dodge_wait -= delta
	if is_on_floor():
		_air_jumps_left = int(stats.of("extra_jumps"))
	if command.jump and (is_on_floor() or _air_jumps_left > 0):
		if not is_on_floor():
			_air_jumps_left -= 1
			arena.effects.dust(global_position, 0.5)
		velocity.y = JUMP_SPEED
	if command.dodge and _dodge_wait <= 0.0:
		_dodge_left = DODGE_TIME
		_dodge_wait = DODGE_COOLDOWN / stats.factor("dodge")
		_dodge_direction = command.move.normalized() if command.move.length() > 0.1 else visual.facing()
		weapon.cancel()
		visual.play_full_body("roll", DODGE_TIME * 1.7)
		arena.effects.sound("swing", global_position, -6.0)

func _move(delta: float) -> void:
	var speed := data.speed * stats.factor("speed") * (_speed_boost if _boost_left > 0.0 else 1.0)
	if weapon.is_attacking():
		speed *= 0.72
	var wanted := command.move.limit_length(1.0) * speed
	var flat := Vector3(velocity.x, 0, velocity.z) - _knockback
	flat = flat.move_toward(wanted, (ACCELERATION if is_on_floor() else AIR_ACCELERATION) * delta)
	if is_dodging():
		flat = _dodge_direction * DODGE_SPEED
	_knockback = _knockback.move_toward(Vector3.ZERO, 32.0 * delta)
	velocity = Vector3(flat.x + _knockback.x, velocity.y + _knockback.y * 0.2 - GRAVITY * arena.gravity * delta, flat.z + _knockback.z)
	move_and_slide()
	_shove_loose_objects()

## Fighters walk through loose crates and debris, but kick them away with real Jolt impulses.
func _shove_loose_objects() -> void:
	for body: RigidBody3D in arena.loose_bodies_near(global_position + Vector3.UP * 0.6, 1.1):
		var away := (body.global_position - global_position).normalized()
		body.apply_central_impulse((away + Vector3.UP * 0.3) * body.mass * clampf(velocity.length() * 0.5, 0.5, 6.0))

func _update_visual(delta: float) -> void:
	var facing := command.move
	if weapon.is_attacking():
		facing = aim_direction()
		visual.aim(facing)
	if is_dodging():
		facing = _dodge_direction
	visual.update_motion(facing, Vector2(velocity.x, velocity.z).length(), is_on_floor(), delta)

func _die() -> void:
	collision_layer = 0
	collision_mask = Layers.WORLD
	weapon.cancel()
	visual.play_death()
	died.emit(self, last_attacker if is_instance_valid(last_attacker) else null)
