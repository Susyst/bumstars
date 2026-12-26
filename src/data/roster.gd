class_name Roster
extends RefCounted
## Every hero and monster in the game. Loaded when first asked for, so data files and scripts can refer to each other.

const HERO_IDS := ["rook", "brick", "nova", "zip"]

static func fighter(id: String) -> FighterData:
	return load("res://data/fighters/%s.tres" % id)

static func heroes() -> Array[FighterData]:
	var all: Array[FighterData] = []
	for id: String in HERO_IDS:
		all.append(fighter(id))
	return all
