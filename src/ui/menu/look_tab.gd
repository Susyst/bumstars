class_name LookTab
extends HBoxContainer
## Changes how your character looks. Fits are only for looks, so any of them goes with any armor.

var hero: HeroProfile
var _preview := HeroPreview.new()

func _ready() -> void:
	add_theme_constant_override("separation", 20)
	var editor := LookEditor.create(hero.look)
	editor.custom_minimum_size.x = 440
	editor.edited.connect(func() -> void: hero.changed.emit())
	add_child(editor)
	_preview.size_flags_horizontal = SIZE_EXPAND_FILL
	_preview.size_flags_vertical = SIZE_EXPAND_FILL
	add_child(_preview)
	hero.changed.connect(_refresh)
	_refresh.call_deferred()

func _refresh() -> void:
	_preview.display(hero.fighter_data())
