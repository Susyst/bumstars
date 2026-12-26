class_name HubMode
extends GameMode
## The city: walk up the stairs to pick a fight, use the workshop and the skill hall, or train in the yard.

signal menu_requested(tab: String)

const YARD_ROBOTS := 6
const YARD_RADIUS := 17.0
const RESPAWN_SECONDS := 2.5
const ITEM_CHANCE := 0.06
const ARCHER_CHANCE := 0.25
var _portals: Array = []
var _stations: Array = []
var _leaving := false
var _yard := Vector3.ZERO

func title() -> String:
	return "Nexus City"

func map_path() -> String:
	return "res://maps/hub.json"

func begin() -> void:
	arena.spawn_player(0, _entrance())
	_portals = arena.map.find_all(Portal)
	_stations = arena.map.find_all(Station)
	_yard = arena.map.points("yard")[0]
	arena.fighter_died.connect(_on_fighter_died)
	for i in YARD_ROBOTS:
		_spawn_robot()

func objective() -> String:
	if in_yard(arena.player):
		return "Training yard: smash robots for XP and gear"
	return "Take the stairs to a fight, or train in the yard"

func prompt() -> String:
	var station := _nearby_station()
	return station.prompt if station else ""

func interact() -> void:
	var station := _nearby_station()
	if station:
		menu_requested.emit(station.tab)

## Puts the player back in the same spot, with the gear, skills and looks they have now.
func refresh_player() -> void:
	var before := arena.player
	var at := before.global_position
	var yaw := arena.camera.yaw
	arena.remove_fighter(before)
	arena.spawn_player(0, at)
	arena.camera.yaw = yaw

## People are only in danger inside the yard.
func can_hurt(attacker: Fighter, victim: Fighter) -> bool:
	return attacker.team != victim.team and in_yard(attacker) and in_yard(victim)

func in_yard(fighter: Fighter) -> bool:
	return Vector2(fighter.global_position.x - _yard.x, fighter.global_position.z - _yard.z).length() < YARD_RADIUS

func rally_point(_fighter: Fighter) -> Vector3:
	return _yard

func _physics_process(_delta: float) -> void:
	for portal: Portal in _portals:
		if portal.is_entered_by(arena.player) and not _leaving:
			_leaving = true
			travel_requested.emit(Places.open(portal.destination))

func _entrance() -> Vector3:
	return arena.map.points("player_spawn")[0]

func _nearby_station() -> Station:
	for station: Station in _stations:
		if station.is_near(arena.player):
			return station
	return null

func _spawn_robot() -> void:
	var at: Vector3 = arena.map.points("yard_spawn").pick_random() + Vector3(randf_range(-1, 1), 0.3, randf_range(-1, 1))
	var id := "archer" if randf() < ARCHER_CHANCE else "scrapper"
	arena.effects.dust(at, 1.0)
	arena.spawn_fighter(Roster.robot(id, hero.level), MONSTERS, at, MonsterController.new(), RaidMode.MONSTER_COLOR)

func _on_fighter_died(victim: Fighter, _killer: Fighter) -> void:
	if victim == arena.player:
		_bring_back(victim)
	else:
		earn(victim.data.xp, 1)
		if randf() < ITEM_CHANCE:
			LootDrop.drop.call_deferred(arena, victim.global_position, roll_item())
		_replace(victim)

func _replace(robot: Fighter) -> void:
	await get_tree().create_timer(RESPAWN_SECONDS, false, true).timeout
	if is_inside_tree():
		arena.remove_fighter(robot)
		_spawn_robot()

func _bring_back(fallen: Fighter) -> void:
	announced.emit("PATCHED UP", Palette.PLAYER)
	await get_tree().create_timer(RESPAWN_SECONDS, false, true).timeout
	if is_inside_tree():
		arena.remove_fighter(fallen)
		arena.spawn_player(0, _entrance())
