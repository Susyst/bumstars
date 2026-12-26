class_name LookEditor
extends VBoxContainer
## The rows for changing a look: outfit, body, face, hair and colours. Used for new characters and in the hub's wardrobe.

signal edited
const LISTS := {"outfit": "Fit", "body": "Body", "face": "Face", "hair": "Hair"}
const COLORS := {"skin": "Skin", "hair_color": "Hair color", "main": "Fit color", "second": "Accent"}
var look: Look

static func create(edited_look: Look) -> LookEditor:
	var editor := LookEditor.new()
	editor.look = edited_look
	editor.add_theme_constant_override("separation", 7)
	editor._fill()
	return editor

func shuffle() -> void:
	var other := Look.random()
	for part: String in Look.CHOICES:
		look.set(part, other.get(part))
	_fill()
	edited.emit()

func _fill() -> void:
	MenuKit.clear(self)
	for part: String in LISTS:
		var names := Look.options(part).map(func(id: String) -> String: return _title(part, id))
		var row := OptionRow.create(LISTS[part], Look.options(part), names, look.get(part))
		row.picked.connect(_change.bind(part))
		add_child(row)
	for part: String in COLORS:
		var row := SwatchRow.create(COLORS[part], Look.options(part), look.get(part))
		row.picked.connect(_change.bind(part))
		add_child(row)

func _title(part: String, id: String) -> String:
	return Tables.read("gear").kinds[id].name if part == "outfit" else id.capitalize()

func _change(value: String, part: String) -> void:
	look.set(part, value)
	edited.emit()
