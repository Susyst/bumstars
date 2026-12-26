class_name CharacterPickerCanvas
extends Control
## The words on the character screen.

const FONT := Effects.FONT
var picker: CharacterPicker

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	mouse_filter = MOUSE_FILTER_IGNORE

func _process(_delta: float) -> void:
	queue_redraw()

func _draw() -> void:
	_centered(size.x * 0.5, 74, "CHOOSE YOUR CHARACTER", 52, Palette.HIGHLIGHT)
	_centered(size.x * 0.5, 108, "You keep them for the whole game", 22, Palette.TEXT)
	for i in picker.characters.size():
		var chosen := i == picker.highlighted
		_centered(picker.screen_x(i), size.y - 128, picker.characters[i].display_name, 40 if chosen else 28, Palette.HIGHLIGHT if chosen else Palette.TEXT)
	var line := 0
	for text in picker.characters[picker.highlighted].blurb.split("\n"):
		_centered(size.x * 0.5, size.y - 78 + line * 28, text, 22, Color.WHITE)
		line += 1

func _centered(x: float, y: float, text: String, font_size: int, color: Color) -> void:
	var at := Vector2(x - FONT.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size).x * 0.5, y)
	draw_string_outline(FONT, at, text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, 10, Palette.INK)
	draw_string(FONT, at, text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, color)
