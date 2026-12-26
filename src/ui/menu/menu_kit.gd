class_name MenuKit
extends RefCounted
## Makes the buttons, panels and labels that every menu uses, so that they all look alike.

const BACK := Color("20254a")
const BUTTON := Color("3a4590")
const CORNER := 10

static func label(text: String, size := 20, color := Palette.TEXT) -> Label:
	var words := Label.new()
	words.text = text
	words.add_theme_font_override("font", Effects.FONT)
	words.add_theme_font_size_override("font_size", size)
	words.add_theme_color_override("font_color", color)
	return words

static func button(text: String, on_press: Callable, color := BUTTON, size := 20) -> Button:
	var made := Button.new()
	made.text = text
	made.add_theme_font_override("font", Effects.FONT)
	made.add_theme_font_size_override("font_size", size)
	paint_button(made, color)
	made.pressed.connect(on_press)
	return made

static func paint_button(target: Button, color: Color) -> void:
	var ink := Palette.INK if color.get_luminance() > 0.45 else Palette.TEXT
	for state: String in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		target.add_theme_color_override(state, ink)
	target.add_theme_color_override("font_disabled_color", Color(Palette.TEXT, 0.4))
	target.add_theme_stylebox_override("normal", box(color, 8))
	target.add_theme_stylebox_override("hover", box(color.lightened(0.18), 8, Color.WHITE))
	target.add_theme_stylebox_override("pressed", box(color.darkened(0.15), 8))
	target.add_theme_stylebox_override("focus", box(Color.TRANSPARENT, 8, Palette.HIGHLIGHT))
	target.add_theme_stylebox_override("disabled", box(color.darkened(0.55), 8))

static func box(color: Color, padding := 16, border := Color.TRANSPARENT) -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = color
	style.set_corner_radius_all(CORNER)
	style.set_content_margin_all(padding)
	style.set_border_width_all(2 if border.a > 0.0 else 0)
	style.border_color = border
	return style

static func panel(color := Color(BACK, 0.93)) -> PanelContainer:
	var made := PanelContainer.new()
	made.add_theme_stylebox_override("panel", box(color, 18))
	return made

static func column(gap := 10) -> VBoxContainer:
	var made := VBoxContainer.new()
	made.add_theme_constant_override("separation", gap)
	return made

static func row(gap := 8) -> HBoxContainer:
	var made := HBoxContainer.new()
	made.add_theme_constant_override("separation", gap)
	return made

static func clear(parent: Node) -> void:
	for child in parent.get_children():
		parent.remove_child(child)
		child.queue_free()
