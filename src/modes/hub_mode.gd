class_name HubMode
extends GameMode
## The safe area: walk through a gate to pick a fight.

var _portals: Array = []
var _leaving := false

func title() -> String:
	return "The Hub"

func map_path() -> String:
	return "res://maps/hub.json"

func begin() -> void:
	arena.spawn_player(hero, 0, arena.map.points("player_spawn")[0])
	_portals = arena.map.find_all(Portal)

func objective() -> String:
	return "Walk through a gate to fight"

func can_hurt(_attacker: Fighter, _victim: Fighter) -> bool:
	return false

func _physics_process(_delta: float) -> void:
	for portal: Portal in _portals:
		if portal.is_entered_by(arena.player) and not _leaving:
			_leaving = true
			travel_requested.emit(_mode_for(portal.destination))

func _mode_for(destination: String) -> GameMode:
	return RaidMode.new() if destination == "raid" else FreeForAllMode.new()
