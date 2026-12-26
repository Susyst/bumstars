class_name HudCanvas
extends Control
## Draws the HUD: health, super, clock, name tags, prompts, announcements and the result.

const FONT := Effects.FONT
const PANEL := Color(Palette.INK, 0.72)
const ANNOUNCE_SECONDS := 2.4
const HELP := "WASD move   Mouse aim   Click attack   Q super   Shift dodge   Space jump   H hub"

var arena: Arena
var _announcement := ""
var _announcement_color := Color.WHITE
var _announcement_left := 0.0
var _result := {}

func watch(new_arena: Arena) -> void:
	arena = new_arena
	_result = {}
	_announcement_left = 0.0
	arena.mode.announced.connect(_on_announced)
	arena.mode.finished.connect(func(won: bool, headline: String, detail: String) -> void:
		_result = {"won": won, "headline": headline, "detail": detail})

func _on_announced(text: String, color: Color) -> void:
	_announcement = text
	_announcement_color = color
	_announcement_left = ANNOUNCE_SECONDS

func _process(delta: float) -> void:
	_announcement_left -= delta
	queue_redraw()

func _draw() -> void:
	if not is_instance_valid(arena) or not is_instance_valid(arena.player):
		return
	_draw_name_tags()
	_draw_objective()
	_draw_boss_bar()
	if _result.is_empty():
		_draw_crosshair()
		_draw_player_panel()
		_draw_prompt()
	else:
		_draw_result()
	_draw_announcement()

func _draw_crosshair() -> void:
	var middle := size * 0.5
	draw_arc(middle, 9.0, 0, TAU, 24, Color(Palette.TEXT, 0.8), 1.6, true)
	draw_circle(middle, 2.0, Color.WHITE)

func _draw_player_panel() -> void:
	var player := arena.player
	var corner := Vector2(28, size.y - 104)
	_text(corner + Vector2(0, -8), player.data.display_name, 26, Palette.HIGHLIGHT)
	if player.power_cubes > 0:
		_text(corner + Vector2(250, -8), "POWER %d" % player.power_cubes, 22, PowerCube.COLOR)
	_bar(Rect2(corner, Vector2(360, 26)), player.health.fraction(), Palette.PLAYER)
	_text(corner + Vector2(12, 20), "%d / %d" % [ceili(player.health.current), roundi(player.health.maximum)], 18, Color.WHITE)
	if player.super_ability:
		var ready := player.super_ability.is_ready()
		var pulse := 0.75 + 0.25 * sin(Time.get_ticks_msec() * 0.008)
		_bar(Rect2(corner + Vector2(0, 34), Vector2(360, 16)), player.super_ability.charge / SuperAbility.FULL, Palette.HIGHLIGHT * (pulse if ready else 0.7))
		if ready:
			_text(corner + Vector2(372, 49), "Q  SUPER READY", 20, Palette.HIGHLIGHT * pulse)
	_text(corner + Vector2(0, 82), HELP, 16, Color(Palette.TEXT, 0.75))

func _draw_objective() -> void:
	var clock := arena.mode.clock()
	if clock != "":
		_centered(44, clock, 40, Color.WHITE)
	_centered(76 if clock != "" else 44, arena.mode.objective(), 24, Palette.TEXT)

func _draw_boss_bar() -> void:
	var raid := arena.mode as RaidMode
	if raid and raid.boss and is_instance_valid(raid.boss) and raid.boss.is_alive():
		_bar(Rect2(size.x * 0.5 - 300, 92, 600, 22), raid.boss.health.fraction(), RaidMode.BOSS_COLOR)

func _draw_name_tags() -> void:
	for fighter in arena.living():
		if fighter == arena.player:
			continue
		var head := fighter.global_position + Vector3.UP * 2.25 * fighter.data.model_scale
		var distance := arena.camera.global_position.distance_to(head)
		if arena.camera.is_position_behind(head) or distance > 45.0:
			continue
		var at := arena.camera.unproject_position(head)
		var width := clampf(900.0 / distance, 36.0, 90.0)
		_bar(Rect2(at - Vector2(width * 0.5, 0), Vector2(width, 7)), fighter.health.fraction(), fighter.accent)
		if fighter.team != GameMode.MONSTERS:
			var text_width := FONT.get_string_size(fighter.display_name, HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x
			_text(at + Vector2(-text_width * 0.5, -6), fighter.display_name, 16, fighter.accent.lightened(0.3))

func _draw_prompt() -> void:
	var hub := arena.mode as HubMode
	var stand := hub.stand_in_reach() if hub else null
	if stand:
		_centered(size.y * 0.66, "E   " + stand.prompt, 30, Color.WHITE)
		var line := 0
		for text in stand.hero.blurb.split("\n"):
			_centered(size.y * 0.66 + 30 + line * 24, text, 20, Palette.TEXT)
			line += 1

func _draw_announcement() -> void:
	if _announcement_left > 0.0 and _result.is_empty():
		_centered(size.y * 0.27, _announcement, 52 if _announcement.length() < 24 else 34, Color(_announcement_color, minf(_announcement_left * 2.0, 1.0)))

func _draw_result() -> void:
	draw_rect(Rect2(0, size.y * 0.34, size.x, size.y * 0.3), Color(PANEL, 0.82))
	_centered(size.y * 0.48, _result.headline, 84, Palette.HIGHLIGHT if _result.won else Palette.DANGER)
	_centered(size.y * 0.56, _result.detail, 30, Color.WHITE)
	_centered(size.y * 0.615, "Back to the hub in a moment", 20, Color(Palette.TEXT, 0.8))

func _bar(rect: Rect2, fraction: float, color: Color) -> void:
	draw_rect(rect, PANEL)
	draw_rect(Rect2(rect.position, Vector2(rect.size.x * clampf(fraction, 0, 1), rect.size.y)), Color(color, 0.9))
	draw_rect(rect, Color(Palette.TEXT, 0.55), false, 1.5)

func _centered(y: float, text: String, font_size: int, color: Color) -> void:
	var width := FONT.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size).x
	_text(Vector2((size.x - width) * 0.5, y), text, font_size, color)

func _text(at: Vector2, text: String, font_size: int, color: Color) -> void:
	draw_string_outline(FONT, at, text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, 7, Color(Palette.INK, color.a * 0.85))
	draw_string(FONT, at, text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, color)
