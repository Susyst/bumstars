class_name Arena
extends Node3D
## One running area: a map, a game mode, and everything alive in it. Also answers "what's near me?".

signal fighter_died(victim: Fighter, killer: Fighter)

var map: GameMap
var mode: GameMode
var effects := Effects.new()
var camera := FollowCamera.new()
var player: Fighter
var fighters: Array[Fighter] = []
var storm: Storm
## Multiplies normal gravity, and how many cubes a crate holds. Match twists change these.
var gravity := 1.0
var cubes_per_crate := 1
## Bonuses that every fighter in this arena gets.
var shared_bonuses := {}

static func create(game_mode: GameMode) -> Arena:
	var arena := Arena.new()
	arena.mode = game_mode
	game_mode.arena = arena
	return arena

## The arena a node lives in, however deep it sits in the map.
static func containing(node: Node) -> Arena:
	while node and not node is Arena:
		node = node.get_parent()
	return node

func _ready() -> void:
	add_child(Atmosphere.new())
	add_child(effects)
	add_child(camera)
	effects.camera = camera
	map = MapLoader.load_map(mode.map_path())
	add_child(map)
	map.build()
	camera.make_current()
	add_child(mode)
	mode.begin()

# --- Fighters ---

func spawn_fighter(data: FighterData, team: int, at: Vector3, controller: FighterController, color: Color) -> Fighter:
	var fighter := Fighter.create(data, self, team, color)
	fighter.stats.add(shared_bonuses)
	fighter.position = at + Vector3.UP * 0.2
	add_child(fighter)
	fighter.set_controller(controller)
	fighter.died.connect(_on_fighter_died)
	fighter.took_damage.connect(_show_damage.bind(fighter))
	fighters.append(fighter)
	return fighter

func spawn_player(team: int, at: Vector3) -> Fighter:
	var controller := PlayerController.new()
	controller.camera = camera
	player = spawn_fighter(mode.hero.fighter_data(), team, at, controller, Palette.PLAYER)
	camera.target = player
	var inward := -at
	camera.yaw = atan2(-inward.x, -inward.z) if inward.length() > 1.0 else 0.0
	player.visual.face(Vector3(inward.x, 0, inward.z + 0.001))
	return player

func remove_fighter(fighter: Fighter) -> void:
	fighters.erase(fighter)
	fighter.queue_free()

func living(team := -1) -> Array[Fighter]:
	return fighters.filter(func(f: Fighter) -> bool: return f.is_alive() and (team < 0 or f.team == team))

func _on_fighter_died(victim: Fighter, killer: Fighter) -> void:
	if killer:
		killer.kills += 1
	effects.dust(victim.global_position + Vector3.UP * 0.3, 1.3, Effects.DUST, 16)
	fighter_died.emit(victim, killer)

func _show_damage(amount: float, source: Fighter, victim: Fighter) -> void:
	if player and (source == player or victim == player):
		var color := Color("ff6a50") if victim == player else Color.WHITE
		effects.floating_text(victim.chest_position() + Vector3.UP, str(roundi(amount)), color)
	if victim == player:
		camera.shake(0.3)

# --- Combat queries ---

func hittables_near(center: Vector3, radius: float, except: Fighter) -> Array:
	return _overlap(center, radius, Layers.FIGHTERS | Layers.BREAKABLE).filter(
		func(body: Node) -> bool: return body != except and body.has_method("take_hit"))

func loose_bodies_near(center: Vector3, radius: float) -> Array:
	return _overlap(center, radius, Layers.LOOSE)

func first_hit(from: Vector3, to: Vector3, except: Fighter) -> Dictionary:
	var query := PhysicsRayQueryParameters3D.create(from, to, Layers.WORLD | Layers.FIGHTERS)
	query.exclude = [except.get_rid()]
	return get_world_3d().direct_space_state.intersect_ray(query)

func can_see(from: Fighter, to: Fighter) -> bool:
	var query := PhysicsRayQueryParameters3D.create(from.chest_position(), to.chest_position(), Layers.WORLD)
	return get_world_3d().direct_space_state.intersect_ray(query).is_empty()

func ground_below(point: Vector3) -> Vector3:
	var query := PhysicsRayQueryParameters3D.create(point, point + Vector3.DOWN * 40.0, Layers.WORLD)
	var hit := get_world_3d().direct_space_state.intersect_ray(query)
	return hit.position if hit else point

## Hurts everything in a ball, less towards the edge, and throws loose objects away.
func explode(center: Vector3, radius: float, damage: float, source: Fighter, push: float) -> void:
	effects.play("fire01" if radius < 4.5 else "fire03", center, radius * 0.28, 2.5)
	effects.dust(center, radius * 0.4, Effects.DUST, 18)
	effects.sound("boom", center, -3.0)
	effects.shake_from(center, radius * 0.1)
	for target in hittables_near(center, radius, source):
		var away: Vector3 = target.global_position - center
		var falloff := lerpf(1.0, 0.55, clampf(away.length() / radius, 0.0, 1.0))
		away.y = 0.0
		target.take_hit(Hit.new(damage * falloff, source, center, away.normalized() * push + Vector3.UP * push * 0.5))
	for body: RigidBody3D in loose_bodies_near(center, radius):
		body.apply_central_impulse(((body.global_position - center).normalized() + Vector3.UP) * body.mass * 7.0)

func _overlap(center: Vector3, radius: float, mask: int) -> Array:
	var sphere := SphereShape3D.new()
	sphere.radius = radius
	var query := PhysicsShapeQueryParameters3D.new()
	query.shape = sphere
	query.transform.origin = center
	query.collision_mask = mask
	var bodies := {}
	for found in get_world_3d().direct_space_state.intersect_shape(query, 48):
		bodies[found.collider] = true
	return bodies.keys()

# --- Finding things ---

func nearest_enemy(of: Fighter, within: float) -> Fighter:
	return _nearest(living().filter(func(f: Fighter) -> bool: return f != of and mode.can_hurt(of, f)), of.global_position, within)

func nearest_cube(to: Vector3, within: float) -> PowerCube:
	return _nearest(get_tree().get_nodes_in_group(PowerCube.GROUP), to, within)

func nearest_crate(to: Vector3, within: float) -> Crate:
	return _nearest(get_tree().get_nodes_in_group(Crate.GROUP), to, within)

func safe_radius() -> float:
	return storm.radius if storm else 1000.0

func _nearest(nodes: Array, to: Vector3, within: float) -> Node3D:
	var best: Node3D = null
	var best_distance := within
	for node: Node3D in nodes:
		var distance := node.global_position.distance_to(to)
		if distance < best_distance:
			best = node
			best_distance = distance
	return best
