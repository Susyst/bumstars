class_name Roster
extends RefCounted
## Finds or makes everyone who isn't the player: robots by name, and rivals with a random look.
## Files are kept in memory, because loading one takes too long to do during a fight.

const ROBOTS := ["scrapper", "archer", "titan"]
## What a rival or robot gains for each level above the first. A player with average gear grows about as fast.
const RIVAL_GROWTH := {"damage": 0.035, "health": 0.035}
const ROBOT_GROWTH := {"damage": 0.05, "health": 0.075}
static var _loaded := {}

static func robot(id: String, level := 1) -> FighterData:
	var data: FighterData = _load("res://data/fighters/%s.tres" % id).duplicate()
	data.level = level
	data.stats = FighterStats.new()
	data.stats.add(ROBOT_GROWTH, level - 1)
	return data

static func rival(weapon_id: String, level := 1) -> FighterData:
	var stats := FighterStats.new()
	stats.add(RIVAL_GROWTH, level - 1)
	return FighterData.hero(Tables.read("looks").names.pick_random(), Look.random(), weapon(weapon_id), stats, level)

static func weapon(id: String) -> WeaponData:
	return _load("res://data/weapons/%s.tres" % id)

## The weapons a hero can carry.
static func weapon_ids() -> Array:
	var kinds: Dictionary = Tables.read("gear").kinds
	return kinds.keys().filter(func(id: String) -> bool: return kinds[id].slot == "weapon")

static func part(part_name: String) -> PackedScene:
	return _load("res://assets/fighters/%s.glb" % part_name)

## Loads every body, face and hairstyle, so that nothing has to be read from disk later.
static func preload_parts() -> void:
	for outfit: String in Tables.read("looks").dyes:
		part("outfit_" + outfit)
	for face: String in Look.options("face"):
		part("face_" + face)
	for hair: String in Look.options("hair"):
		part("hair_" + hair)

static func _load(path: String) -> Resource:
	if not _loaded.has(path):
		_loaded[path] = load(path)
	return _loaded[path]
