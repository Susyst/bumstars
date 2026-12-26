class_name HubMode
extends GameMode
## The safe area: choose a hero and walk through a gate.

var _portals: Array = []
var _stands: Array = []
var _leaving := false

func title() -> String:
	return "The Hub"

func map_path() -> String:
	return "res://maps/hub.json"

func begin() -> void:
	arena.spawn_player(hero, 0, arena.map.points("player_spawn")[0])
	_portals = arena.map.find_all(Portal)
	_stands = arena.map.find_all(HeroStand)

func objective() -> String:
	return "Pick a hero, then walk through a gate"

func can_hurt(_attacker: Fighter, _victim: Fighter) -> bool:
	return false

func _physics_process(_delta: float) -> void:
	for portal: Portal in _portals:
		if portal.is_entered_by(arena.player) and not _leaving:
			_leaving = true
			travel_requested.emit(_mode_for(portal.destination))

func _mode_for(destination: String) -> GameMode:
	return RaidMode.new() if destination == "raid" else FreeForAllMode.new()

## The stand the player is close enough to use, or null.
func stand_in_reach() -> HeroStand:
	for stand: HeroStand in _stands:
		if stand.is_near(arena.player) and stand.hero != hero:
			return stand
	return null

func _unhandled_input(event: InputEvent) -> void:
	var stand := stand_in_reach()
	if stand and event.is_action_pressed("interact"):
		_switch_hero(stand.hero)

func _switch_hero(new_hero: FighterData) -> void:
	hero = new_hero
	hero_chosen.emit(new_hero)
	var at := arena.player.global_position
	var view := Vector2(arena.camera.yaw, arena.camera.pitch)
	arena.remove_fighter(arena.player)
	arena.spawn_player(new_hero, 0, at)
	arena.camera.yaw = view.x
	arena.camera.pitch = view.y
	arena.effects.dust(at, 1.0)
	arena.effects.interface_sound("craft")
