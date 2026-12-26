class_name HudPart
extends Control
## Base class for one piece of the HUD. Holds the drawing helpers that all of them share.

const FONT := Effects.FONT
const PANEL := Color(Palette.INK, 0.72)
var arena: Arena

func _init() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	mouse_filter = MOUSE_FILTER_IGNORE

## Called when a new area opens. Subclasses connect to it here.
func watch(new_arena: Arena) -> void:
	arena = new_arena

func _process(_delta: float) -> void:
	queue_redraw()

func _draw() -> void:
	if is_instance_valid(arena) and is_instance_valid(arena.player):
		_draw_part()

func _draw_part() -> void:
	pass

func _bar(rect: Rect2, fraction: float, color: Color) -> void:
	draw_rect(rect, PANEL)
	draw_rect(Rect2(rect.position, Vector2(rect.size.x * clampf(fraction, 0, 1), rect.size.y)), Color(color, 0.9))
	draw_rect(rect, Color(Palette.TEXT, 0.55), false, 1.5)

func _centered(y: float, text: String, font_size: int, color: Color) -> void:
	_text(Vector2((size.x - _width(text, font_size)) * 0.5, y), text, font_size, color)

func _width(text: String, font_size: int) -> float:
	return FONT.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size).x

func _text(at: Vector2, text: String, font_size: int, color: Color) -> void:
	draw_string_outline(FONT, at, text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, 7, Color(Palette.INK, color.a * 0.85))
	draw_string(FONT, at, text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, color)

## The sign for a power cube: a different shape for each kind, so that colour isn't the only difference.
func _cube_icon(center: Vector2, kind: String, radius: float, strength := 1.0) -> void:
	var sides: int = Tables.read("cubes")[kind].sides
	var points := PackedVector2Array()
	for i in sides:
		points.append(center + Vector2.UP.rotated(TAU * i / sides) * radius)
	draw_colored_polygon(points, Color(PowerCube.color_of(kind), strength))
	points.append(points[0])
	draw_polyline(points, Color(Palette.INK, strength), maxf(radius * 0.18, 1.5), true)
