class_name MatchBanner
extends HudPart
## What the whole area is about: clock, objective, boss health, announcements, prompts and the result.

const ANNOUNCE_SECONDS := 2.6
var _words := ""
var _color := Color.WHITE
var _left := 0.0
var _result := {}

func watch(new_arena: Arena) -> void:
	super(new_arena)
	_result = {}
	_left = 0.0
	arena.mode.announced.connect(announce)
	arena.mode.finished.connect(func(won: bool, headline: String, detail: String) -> void:
		_result = {"won": won, "headline": headline, "detail": detail})

func announce(words: String, color: Color) -> void:
	_words = words
	_color = color
	_left = ANNOUNCE_SECONDS

func _process(delta: float) -> void:
	super(delta)
	_left -= delta

func _draw_part() -> void:
	var clock := arena.mode.clock()
	if clock != "":
		_centered(44, clock, 40, Color.WHITE)
	_centered(76 if clock != "" else 44, arena.mode.objective(), 24, Palette.TEXT)
	_draw_boss_bar()
	if _result.is_empty():
		_draw_crosshair()
		_draw_prompt()
		if _left > 0.0:
			_centered(size.y * 0.27, _words, 52 if _words.length() < 24 else 34, Color(_color, minf(_left * 2.0, 1.0)))
	else:
		_draw_result()

func _draw_crosshair() -> void:
	var middle := size * 0.5
	draw_arc(middle, 9.0, 0, TAU, 24, Color(Palette.TEXT, 0.8), 1.6, true)
	draw_circle(middle, 2.0, Color.WHITE)

func _draw_prompt() -> void:
	var prompt := arena.mode.prompt()
	if prompt != "":
		_centered(size.y * 0.64, "E   " + prompt, 30, Palette.HIGHLIGHT)

func _draw_boss_bar() -> void:
	var raid := arena.mode as RaidMode
	if raid and raid.boss and is_instance_valid(raid.boss) and raid.boss.is_alive():
		_bar(Rect2(size.x * 0.5 - 300, 92, 600, 22), raid.boss.health.fraction(), RaidMode.BOSS_COLOR)

func _draw_result() -> void:
	var mode := arena.mode
	draw_rect(Rect2(0, size.y * 0.3, size.x, size.y * 0.38), Color(PANEL, 0.82))
	_centered(size.y * 0.43, _result.headline, 84, Palette.HIGHLIGHT if _result.won else Palette.DANGER)
	_centered(size.y * 0.5, _result.detail, 28, Color.WHITE)
	_centered(size.y * 0.555, "+%d XP     +%d scrap" % [mode.earned_xp, mode.earned_scrap], 26, Color("c49bff"))
	if not mode.found.is_empty():
		_centered(size.y * 0.605, "Found: " + ", ".join(mode.found.map(func(item: GearItem) -> String: return item.title())), 22, mode.found[-1].color())
	_centered(size.y * 0.655, "Back to the hub in a moment", 18, Color(Palette.TEXT, 0.8))
