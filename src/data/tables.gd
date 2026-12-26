class_name Tables
extends RefCounted
## Reads the JSON files in data/, each once: gear, skills, looks, cubes, twists and places.

static var _files := {}

static func read(file: String) -> Dictionary:
	if not _files.has(file):
		var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://data/%s.json" % file))
		assert(parsed is Dictionary, "Bad data file: " + file)
		_files[file] = parsed
	return _files[file]

## Like read, without the entry that explains the file.
static func entries(file: String) -> Dictionary:
	var all := read(file).duplicate()
	all.erase("about")
	return all

## Picks a key at random. Keys with more weight come up more often.
static func weighted(options: Dictionary) -> Variant:
	var total := 0.0
	for key: Variant in options:
		total += options[key]
	var roll := randf() * total
	for key: Variant in options:
		roll -= options[key]
		if roll <= 0.0:
			return key
	return options.keys()[-1]
