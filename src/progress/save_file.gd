class_name SaveFile
extends RefCounted
## Keeps the player's characters on this device. JSON, because loading it can never run code.

const PATH := "user://heroes.json"
const SLOTS := 3

static func load_heroes(path := PATH) -> Array[HeroProfile]:
	var heroes: Array[HeroProfile] = []
	if not FileAccess.file_exists(path):
		return heroes
	var saved: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	if saved is Dictionary and saved.get("heroes") is Array:
		for entry: Variant in saved.heroes:
			if entry is Dictionary and heroes.size() < SLOTS:
				heroes.append(HeroProfile.from_dictionary(entry))
	return heroes

static func store(heroes: Array[HeroProfile], path := PATH) -> bool:
	var file := FileAccess.open(path, FileAccess.WRITE)
	if file == null:
		return false
	file.store_string(JSON.stringify({"version": 1, "heroes": heroes.map(func(hero: HeroProfile) -> Dictionary: return hero.to_dictionary())}))
	return true
