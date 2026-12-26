class_name NameTags
extends HudPart
## Names, health and power cubes over everyone's heads.

const FARTHEST := 55.0

func _draw_part() -> void:
	for fighter in arena.living():
		if fighter != arena.player:
			_draw_tag(fighter)

func _draw_tag(fighter: Fighter) -> void:
	var head := fighter.global_position + Vector3.UP * 2.45 * fighter.data.model_scale
	var distance := arena.camera.global_position.distance_to(head)
	if arena.camera.is_position_behind(head) or distance > FARTHEST:
		return
	var at := arena.camera.unproject_position(head)
	var width := clampf(900.0 / distance, 36.0, 90.0)
	_bar(Rect2(at - Vector2(width * 0.5, 0), Vector2(width, 7)), fighter.health.fraction(), fighter.accent)
	var words := "Lv %d" % fighter.data.level if fighter.team == GameMode.MONSTERS else fighter.display_name
	_text(at + Vector2(-_width(words, 16) * 0.5, -6), words, 16, fighter.accent.lightened(0.3))
	if fighter.cube_count() > 0:
		_draw_cubes(fighter, at + Vector2(0, -34))

func _draw_cubes(fighter: Fighter, at: Vector2) -> void:
	var x := at.x - fighter.cubes.size() * 17.0
	for kind: String in fighter.cubes:
		_cube_icon(Vector2(x + 8, at.y), kind, 8.0)
		_text(Vector2(x + 18, at.y + 6), str(fighter.cubes[kind]), 16, Color.WHITE)
		x += 34.0
