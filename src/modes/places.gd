class_name Places
extends RefCounted
## Turns the name of a place from data/places.json into a game mode, ready to play.

static func open(id: String) -> GameMode:
	var place: Dictionary = Tables.read("places")[id]
	var rules := {"pvp": FreeForAllMode, "raid": RaidMode}
	var mode: GameMode = rules[place.mode].new()
	mode.place = place
	return mode

static func ids() -> Array:
	return Tables.entries("places").keys()
