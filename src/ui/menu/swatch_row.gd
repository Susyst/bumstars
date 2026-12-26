class_name SwatchRow
extends HBoxContainer
## One colour from a list, shown as coloured squares.

signal picked(value: String)
const SQUARE := Vector2(25, 25)
var _buttons := {}

static func create(title: String, colors: Array, current: String) -> SwatchRow:
	var row := SwatchRow.new()
	row.add_theme_constant_override("separation", 4)
	var heading := MenuKit.label(title, 16, Color(Palette.TEXT, 0.75))
	heading.custom_minimum_size.x = 96
	row.add_child(heading)
	for color: String in colors:
		var square := Button.new()
		square.custom_minimum_size = SQUARE
		square.pressed.connect(row._pick.bind(color))
		row._buttons[color] = square
		row.add_child(square)
	row._mark(current)
	return row

func _pick(color: String) -> void:
	_mark(color)
	picked.emit(color)

func _mark(chosen: String) -> void:
	for color: String in _buttons:
		var edge := Color.WHITE if color == chosen else Color(Palette.INK, 0.6)
		for state: String in ["normal", "hover", "pressed", "focus"]:
			_buttons[color].add_theme_stylebox_override(state, MenuKit.box(Color(color), 0, Palette.HIGHLIGHT if state == "focus" else edge))
