class_name Hud
extends CanvasLayer
## Everything drawn on top of the game. Reads the arena, never changes it.

const FADE_SECONDS := 0.5
var _banner := MatchBanner.new()
var _parts: Array[HudPart] = [NameTags.new(), PlayerPanel.new(), _banner]
var _curtain := ColorRect.new()
var _loading := Label.new()

func _ready() -> void:
	for part in _parts:
		add_child(part)
	_curtain.color = Palette.INK
	_curtain.set_anchors_preset(Control.PRESET_FULL_RECT)
	_curtain.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_curtain)
	_loading.set_anchors_preset(Control.PRESET_FULL_RECT)
	_loading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_loading.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_loading.add_theme_font_override("font", Effects.FONT)
	_loading.add_theme_font_size_override("font_size", 64)
	_loading.add_theme_color_override("font_color", Palette.HIGHLIGHT)
	_curtain.add_child(_loading)

func show_loading(text: String) -> void:
	for part in _parts:
		part.arena = null
	_curtain.visible = true
	_curtain.modulate.a = 1.0
	_loading.text = text

func watch(arena: Arena) -> void:
	for part in _parts:
		part.watch(arena)
	reveal()

func announce(words: String, color: Color) -> void:
	_banner.announce(words, color)

## Hidden while a menu covers the screen.
func set_parts_visible(shown: bool) -> void:
	for part in _parts:
		part.visible = shown

func reveal() -> void:
	var fade := create_tween()
	fade.tween_interval(0.35)
	fade.tween_property(_curtain, "modulate:a", 0.0, FADE_SECONDS)
	fade.tween_callback(_curtain.hide)
