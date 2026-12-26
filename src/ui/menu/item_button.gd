class_name ItemButton
extends Button
## One item in the gear menu, in the colour of its rarity.

static func create(item: GearItem, on_press: Callable, chosen := false, worn := false) -> ItemButton:
	var made := ItemButton.new()
	made.text = "%s\n%s  Lv %d   Power %d%s" % [item.title(), item.rarity_name(), item.level, item.power(), "   WORN" if worn else ""]
	made.alignment = HORIZONTAL_ALIGNMENT_LEFT
	made.custom_minimum_size = Vector2(268, 62)
	made.add_theme_font_override("font", Effects.FONT)
	made.add_theme_font_size_override("font_size", 15)
	for state: String in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		made.add_theme_color_override(state, item.color().lightened(0.2))
	for state: String in ["normal", "hover", "pressed", "focus"]:
		var style := MenuKit.box(Color(MenuKit.BUTTON if chosen else Palette.INK, 0.95 if state != "hover" else 0.7), 8, Color.WHITE if chosen else Color(item.color(), 0.65))
		made.add_theme_stylebox_override(state, style)
	made.pressed.connect(on_press)
	return made
