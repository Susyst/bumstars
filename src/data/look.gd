class_name Look
extends RefCounted
## What a character looks like: which face, hair and outfit, and their colours. data/looks.json lists the choices.

const CHOICES := {"outfit": "outfits", "body": "bodies", "face": "faces", "hair": "hair", "skin": "skins", "hair_color": "hair_colors", "main": "colors", "second": "colors"}
var outfit := "knight"
## A body build from the list, which stretches the model.
var body := "Athletic"
var face := "bold"
var hair := "swept"
var skin := "#f0ae7c"
var hair_color := "#ffd257"
var main := "#2a6df0"
var second := "#e5343d"

static func random() -> Look:
	var look := Look.new()
	for part: String in CHOICES:
		look.set(part, options(part).pick_random())
	return look

static func options(part: String) -> Array:
	var choices: Variant = Tables.read("looks")[CHOICES[part]]
	return choices.keys() if choices is Dictionary else choices

func to_dictionary() -> Dictionary:
	var saved := {}
	for part: String in CHOICES:
		saved[part] = get(part)
	return saved

## Anything unknown in a save file keeps its default.
static func from_dictionary(saved: Dictionary) -> Look:
	var look := Look.new()
	for part: String in CHOICES:
		if saved.get(part) in options(part):
			look.set(part, saved[part])
	return look

func copy() -> Look:
	return Look.from_dictionary(to_dictionary())

func proportions() -> Vector3:
	var build: Array = Tables.read("looks").bodies[body]
	return Vector3(build[0], build[1], build[0])

## Which paints change into which colour, for Dye.
func dyes() -> Dictionary:
	var swaps := {}
	for paint: String in Tables.read("looks").dyes[outfit].main:
		swaps[paint] = Color(main)
	for paint: String in Tables.read("looks").dyes[outfit].second:
		swaps[paint] = Color(second)
	return swaps
