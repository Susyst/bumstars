class_name PlayerPanel
extends HudPart
## The player's own corner: name, level, health, super and power cubes.

const WIDTH := 360.0
const HELP := "WASD move   Mouse aim   Click attack   Q super   Shift dodge   Space jump   H hub"
const HUB_HELP := "WASD move   E use   Tab gear   K skills   H hub   Click attack   Shift dodge   Space jump"
const XP_SECONDS := 1.6
var _xp_shown := 0
var _xp_left := 0.0

func watch(new_arena: Arena) -> void:
	super(new_arena)
	arena.mode.earned.connect(func(xp: int) -> void:
		_xp_shown = xp + (_xp_shown if _xp_left > 0.0 else 0)
		_xp_left = XP_SECONDS)

func _process(delta: float) -> void:
	super(delta)
	_xp_left -= delta

func _draw_part() -> void:
	var player := arena.player
	var hero := arena.mode.hero
	var corner := Vector2(28, size.y - 116)
	_text(corner + Vector2(0, -8), player.display_name, 26, Palette.HIGHLIGHT)
	_draw_level(hero, corner)
	_bar(Rect2(corner, Vector2(WIDTH, 26)), player.health.fraction(), Palette.PLAYER)
	_text(corner + Vector2(12, 20), "%d / %d" % [ceili(player.health.current), roundi(player.health.maximum)], 18, Color.WHITE)
	if player.super_ability:
		_draw_super(player.super_ability, corner + Vector2(0, 34))
	_draw_xp(hero, corner + Vector2(0, 56))
	_text(corner + Vector2(0, 94), HUB_HELP if arena.mode is HubMode else HELP, 16, Color(Palette.TEXT, 0.75))
	if not arena.mode is HubMode:
		_draw_cubes(player, corner + Vector2(0, -58))

func _draw_level(hero: HeroProfile, corner: Vector2) -> void:
	var words := "LEVEL %d" % hero.level
	if hero.skill_points() > 0:
		words = "%d SKILL POINT%s   " % [hero.skill_points(), "S" if hero.skill_points() > 1 else ""] + words
	_text(corner + Vector2(WIDTH - _width(words, 18), -8), words, 18, Color("c49bff") if hero.skill_points() > 0 else Palette.TEXT)

func _draw_super(ability: SuperAbility, at: Vector2) -> void:
	var ready := ability.is_ready()
	var pulse := 0.75 + 0.25 * sin(Time.get_ticks_msec() * 0.008)
	_bar(Rect2(at, Vector2(WIDTH, 16)), ability.charge / SuperAbility.FULL, Palette.HIGHLIGHT * (pulse if ready else 0.7))
	if ready:
		_text(at + Vector2(WIDTH + 12, 15), "Q  SUPER READY", 20, Palette.HIGHLIGHT * pulse)

func _draw_xp(hero: HeroProfile, at: Vector2) -> void:
	var is_highest := hero.level >= HeroProfile.highest_level()
	_bar(Rect2(at, Vector2(WIDTH, 9)), 1.0 if is_highest else float(hero.xp) / hero.xp_needed(), Color("b07bff"))
	if _xp_left > 0.0:
		_text(at + Vector2(WIDTH + 12, 10), "+%d XP" % _xp_shown, 20, Color("c49bff", minf(_xp_left * 2.0, 1.0)))

## All kinds are always there, so you can see what's still missing.
func _draw_cubes(player: Fighter, at: Vector2) -> void:
	var x := at.x
	for kind: String in Tables.entries("cubes"):
		var count: int = player.cubes.get(kind, 0)
		draw_rect(Rect2(x, at.y - 18, 84, 36), PANEL)
		_cube_icon(Vector2(x + 20, at.y), kind, 13.0, 1.0 if count > 0 else 0.35)
		_text(Vector2(x + 42, at.y + 9), str(count), 24, Color.WHITE if count > 0 else Color(Palette.TEXT, 0.45))
		x += 92.0
