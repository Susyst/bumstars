class_name Hud
extends CanvasLayer
## Everything drawn on top of the game. Reads the arena, never changes it.

const FADE_SECONDS := 0.5
var _canvas := HudCanvas.new()
var _curtain := ColorRect.new()
var _loading := Label.new()

func _ready() -> void:
	_canvas.set_anchors_preset(Control.PRESET_FULL_RECT)
	_canvas.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_canvas)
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
	_canvas.arena = null
	_curtain.visible = true
	_curtain.modulate.a = 1.0
	_loading.text = text

func watch(arena: Arena) -> void:
	_canvas.watch(arena)
	reveal()

func reveal() -> void:
	var fade := create_tween()
	fade.tween_interval(0.35)
	fade.tween_property(_curtain, "modulate:a", 0.0, FADE_SECONDS)
	fade.tween_callback(_curtain.hide)
