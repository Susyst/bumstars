class_name OptionRow
extends HBoxContainer
## One choice from a list, with arrows to step through it.

signal picked(value: String)
var _choices: Array = []
var _names: Array = []
var _index := 0
var _shown := MenuKit.label("", 18)

static func create(title: String, choices: Array, names: Array, current: String) -> OptionRow:
	var row := OptionRow.new()
	row._choices = choices
	row._names = names
	row._index = maxi(choices.find(current), 0)
	var heading := MenuKit.label(title, 16, Color(Palette.TEXT, 0.75))
	heading.custom_minimum_size.x = 96
	row.add_child(heading)
	row.add_child(MenuKit.button("<", row._step.bind(-1), MenuKit.BUTTON, 16))
	row._shown.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	row._shown.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(row._shown)
	row.add_child(MenuKit.button(">", row._step.bind(1), MenuKit.BUTTON, 16))
	row._show_choice()
	return row

func _step(by: int) -> void:
	_index = posmod(_index + by, _choices.size())
	_show_choice()
	picked.emit(_choices[_index])

func _show_choice() -> void:
	_shown.text = _names[_index]
