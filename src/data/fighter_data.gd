class_name FighterData
extends Resource
## Everything that makes one fighter different from another. Robots are files in data/fighters, people are put together by hero().

@export var display_name := ""
@export var model: PackedScene
@export var weapon: WeaponData
@export var super_script: Script
@export var super_charge_per_second := 2.5
@export var max_health := 100.0
@export var speed := 6.5
@export var model_scale := 1.0
@export var xp := 0
var level := 1
var stats := FighterStats.new()
## Only people have one. Robots show their model as it is.
var look: Look

static func hero(hero_name: String, hero_look: Look, carried: WeaponData, bonuses: FighterStats, at_level: int) -> FighterData:
	var data := FighterData.new()
	data.display_name = hero_name
	data.look = hero_look
	data.weapon = carried
	data.super_script = carried.super_script
	data.max_health = carried.wielder_health
	data.speed = carried.wielder_speed
	data.stats = bonuses
	data.level = at_level
	return data
