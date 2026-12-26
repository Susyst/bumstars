class_name TitleScreen
extends Control
## The first screen: pick one of your saved characters or make a new one.

signal chosen(hero: HeroProfile)
signal new_wanted
signal delete_wanted(hero: HeroProfile)

var heroes: Array[HeroProfile] = []
var _shown := 0
var _sure := false
var _preview := HeroPreview.new()
var _list := MenuKit.column(12)

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	_preview.shift = -1.0
	_preview.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	add_child(_preview)
	var title := MenuKit.label("BUMSTARS", 84, Palette.HIGHLIGHT)
	title.add_theme_color_override("font_outline_color", Palette.INK)
	title.add_theme_constant_override("outline_size", 18)
	title.position = Vector2(56, 40)
	add_child(title)
	_list.position = Vector2(56, 180)
	_list.custom_minimum_size.x = 440
	add_child(_list)
	_refresh()

func _refresh() -> void:
	MenuKit.clear(_list)
	for i in heroes.size():
		_list.add_child(_hero_button(i))
	if heroes.size() < SaveFile.SLOTS:
		_list.add_child(MenuKit.button("+  New character", func() -> void: new_wanted.emit(), Color("2f8f6b"), 22))
	if heroes.is_empty():
		_preview.display(Roster.rival("energy_sword"))
		return
	_shown = mini(_shown, heroes.size() - 1)
	_preview.display(heroes[_shown].fighter_data())
	var buttons := MenuKit.row()
	var play := MenuKit.button("PLAY", func() -> void: chosen.emit(heroes[_shown]), Palette.HIGHLIGHT, 30)
	play.size_flags_horizontal = SIZE_EXPAND_FILL
	buttons.add_child(play)
	buttons.add_child(MenuKit.button("Really delete?" if _sure else "Delete", _delete, Palette.DANGER if _sure else MenuKit.BUTTON, 18))
	_list.add_child(buttons)
	play.grab_focus()

func _hero_button(index: int) -> Button:
	var hero := heroes[index]
	var weapon: GearItem = hero.worn.weapon
	var made := MenuKit.button("%s     Level %d     %s" % [hero.hero_name, hero.level, weapon.info().name], _show_hero.bind(index), Color("5a68d8") if index == _shown else MenuKit.BUTTON, 20)
	made.alignment = HORIZONTAL_ALIGNMENT_LEFT
	return made

func _show_hero(index: int) -> void:
	_shown = index
	_sure = false
	_refresh()

## Deleting takes two presses, because it can't be undone.
func _delete() -> void:
	if _sure:
		delete_wanted.emit(heroes[_shown])
		_shown = 0
	_sure = not _sure
	_refresh()
