class_name HeroMenu
extends Control
## The menu for your own character in the hub: gear, skills and looks.

signal closed
const TABS := {"gear": "GEAR", "skills": "SKILLS", "look": "LOOKS"}
var hero: HeroProfile
var tab := "gear"
var _tabs := MenuKit.row()
var _page := MarginContainer.new()
var _wallet := MenuKit.label("", 20, Palette.HIGHLIGHT)

static func create(for_hero: HeroProfile, first_tab: String) -> HeroMenu:
	var menu := HeroMenu.new()
	menu.hero = for_hero
	menu.tab = first_tab
	return menu

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	var shade := ColorRect.new()
	shade.color = Color(Palette.INK, 0.55)
	shade.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	add_child(shade)
	var panel := MenuKit.panel()
	panel.set_anchors_and_offsets_preset(PRESET_FULL_RECT, PRESET_MODE_MINSIZE, 32)
	add_child(panel)
	var list := MenuKit.column(12)
	panel.add_child(list)
	list.add_child(_top_row())
	_page.size_flags_vertical = SIZE_EXPAND_FILL
	list.add_child(_page)
	hero.changed.connect(_show_wallet)
	_show_wallet()
	open(tab)

func _top_row() -> HBoxContainer:
	var row := MenuKit.row(12)
	row.add_child(_tabs)
	_wallet.size_flags_horizontal = SIZE_EXPAND_FILL
	_wallet.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	row.add_child(_wallet)
	row.add_child(MenuKit.button("X", func() -> void: closed.emit(), Palette.DANGER))
	return row

func open(wanted: String) -> void:
	tab = wanted
	MenuKit.clear(_tabs)
	for id: String in TABS:
		_tabs.add_child(MenuKit.button(TABS[id], open.bind(id), Palette.HIGHLIGHT if id == tab else MenuKit.BUTTON, 22))
	MenuKit.clear(_page)
	var pages := {"gear": GearTab, "skills": SkillTab, "look": LookTab}
	var page: Control = pages[tab].new()
	page.hero = hero
	_page.add_child(page)

func _show_wallet() -> void:
	_wallet.text = "%s   Level %d   Scrap %d   Skill points %d" % [hero.hero_name, hero.level, hero.scrap, hero.skill_points()]

func _unhandled_input(event: InputEvent) -> void:
	for action: String in ["ui_cancel", "gear", "skills", "interact"]:
		if event.is_action_pressed(action):
			get_viewport().set_input_as_handled()
			closed.emit()
			return
