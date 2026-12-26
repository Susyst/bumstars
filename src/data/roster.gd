class_name Roster
extends RefCounted
## Every hero and monster in the game. Loaded when first asked for, so data files and scripts can refer to each other.

const HERO_IDS := ["rook", "brick", "nova", "zip"]
const MONSTER_IDS := ["scrapper", "gunner", "titan"]
## Keeps every fighter in memory, because loading one takes too long to do during a fight.
static var _loaded := {}

static func fighter(id: String) -> FighterData:
	if not _loaded.has(id):
		_loaded[id] = load("res://data/fighters/%s.tres" % id)
	return _loaded[id]

static func heroes() -> Array[FighterData]:
	return _all(HERO_IDS)

static func everyone() -> Array[FighterData]:
	return _all(HERO_IDS + MONSTER_IDS)

static func _all(ids: Array) -> Array[FighterData]:
	var all: Array[FighterData] = []
	for id: String in ids:
		all.append(fighter(id))
	return all
