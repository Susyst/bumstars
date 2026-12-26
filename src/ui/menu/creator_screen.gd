class_name CreatorScreen
extends Control
## Makes a new character: name, looks and first weapon.

signal created(hero: HeroProfile)
signal cancelled

const LONGEST_NAME := 16
var _look := Look.random()
var _weapon := "energy_sword"
var _preview := HeroPreview.new()
var _name := LineEdit.new()
var _about := MenuKit.label("", 16, Color(Palette.TEXT, 0.85))

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	_preview.shift = -1.15
	_preview.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	add_child(_preview)
	var panel := MenuKit.panel()
	panel.position = Vector2(36, 28)
	panel.custom_minimum_size = Vector2(440, 0)
	add_child(panel)
	var list := MenuKit.column(8)
	panel.add_child(list)
	list.add_child(MenuKit.label("CREATE YOUR CHARACTER", 28, Palette.HIGHLIGHT))
	list.add_child(_name_row())
	var editor := LookEditor.create(_look)
	editor.edited.connect(_refresh)
	list.add_child(editor)
	list.add_child(_weapon_row())
	_about.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_about.custom_minimum_size = Vector2(400, 44)
	list.add_child(_about)
	var buttons := MenuKit.row()
	buttons.add_child(MenuKit.button("Back", func() -> void: cancelled.emit()))
	buttons.add_child(MenuKit.button("Surprise me", editor.shuffle))
	var start := MenuKit.button("START", _finish, Palette.HIGHLIGHT, 24)
	start.size_flags_horizontal = SIZE_EXPAND_FILL
	buttons.add_child(start)
	list.add_child(buttons)
	_refresh()

func _name_row() -> HBoxContainer:
	var row := MenuKit.row()
	var heading := MenuKit.label("Name", 16, Color(Palette.TEXT, 0.75))
	heading.custom_minimum_size.x = 96
	row.add_child(heading)
	_name.placeholder_text = "Type your name"
	_name.max_length = LONGEST_NAME
	_name.size_flags_horizontal = SIZE_EXPAND_FILL
	_name.add_theme_font_override("font", Effects.FONT)
	_name.add_theme_font_size_override("font_size", 20)
	_name.add_theme_stylebox_override("normal", MenuKit.box(Palette.INK, 8, MenuKit.BUTTON))
	row.add_child(_name)
	return row

func _weapon_row() -> OptionRow:
	var ids := Roster.weapon_ids()
	var row := OptionRow.create("Weapon", ids, ids.map(func(id: String) -> String: return Tables.read("gear").kinds[id].name), _weapon)
	row.picked.connect(func(id: String) -> void:
		_weapon = id
		_refresh())
	return row

func _refresh() -> void:
	var weapon := Roster.weapon(_weapon)
	_about.text = "Health %d   Speed %.1f   Super: %s\nYou can find and use every weapon later." % [weapon.wielder_health, weapon.wielder_speed, weapon.super_name]
	_preview.display(FighterData.hero("", _look.copy(), weapon, FighterStats.new(), 1))

func _finish() -> void:
	var called := _name.text.strip_edges()
	created.emit(HeroProfile.create(called if called != "" else Tables.read("looks").names.pick_random(), _look, _weapon))
