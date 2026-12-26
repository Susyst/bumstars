class_name FreeForAllMode
extends GameMode
## Short PvP match: everyone for themselves, last one standing wins. Bots fill the empty spots.

const FIGHTERS := 8
const STORM_SCHEDULE := [[0.0, 46.0], [45.0, 46.0], [90.0, 27.0], [130.0, 13.0], [170.0, 0.5]]
const BOT_NAMES := ["Crumbs", "Yoink", "Turbo", "Moss", "Biscuit", "Wompus", "Pickle", "Dizzy", "Clonk", "Noodle"]
const RIVAL_COLORS: Array[Color] = [Color("c0392b"), Color("d07a2c"), Color("8a5aa8"), Color("d0b23c"), Color("4a86b0"), Color("3f9e6e"), Color("c45a8a")]
var _time := 0.0

func title() -> String:
	return "Skyline Arena"

func map_path() -> String:
	return "res://maps/arena.json"

func begin() -> void:
	var spawns := arena.map.points("spawn").duplicate()
	spawns.shuffle()
	arena.spawn_player(hero, 0, spawns[0])
	var names := BOT_NAMES.duplicate()
	names.shuffle()
	var characters := _mixed_characters()
	for i in range(1, FIGHTERS):
		var bot := arena.spawn_fighter(characters[i - 1], i, spawns[i], BotController.new(), RIVAL_COLORS[i - 1])
		bot.display_name = names[i]
	arena.storm = Storm.create(arena, STORM_SCHEDULE)
	arena.add_child(arena.storm)
	arena.fighter_died.connect(_on_fighter_died)
	arena.effects.interface_sound("horn")
	announced.emit("FIGHT!", Palette.HIGHLIGHT)

## Everyone is in the match equally often, counting the player.
func _mixed_characters() -> Array[FighterData]:
	var everyone: Array[FighterData] = []
	while everyone.size() < FIGHTERS:
		everyone.append_array(Roster.heroes())
	everyone.erase(hero)
	everyone.shuffle()
	return everyone

func objective() -> String:
	return "%d fighters left" % arena.living().size()

func clock() -> String:
	return format_time(STORM_SCHEDULE[-1][0] - _time)

func _physics_process(delta: float) -> void:
	var before := _time
	_time += delta
	if before < STORM_SCHEDULE[1][0] and _time >= STORM_SCHEDULE[1][0]:
		announced.emit("THE ENERGY WALL IS CLOSING", Palette.DANGER)
		arena.effects.interface_sound("horn")

func _on_fighter_died(victim: Fighter, killer: Fighter) -> void:
	for i in victim.power_cubes + 1:
		PowerCube.drop.call_deferred(arena, victim.global_position + Vector3(randf_range(-1.2, 1.2), 0, randf_range(-1.2, 1.2)))
	announced.emit("%s took out %s" % [killer.display_name, victim.display_name] if killer else "%s fell" % victim.display_name, victim.accent)
	var left := arena.living()
	if victim == arena.player:
		_watch_someone_else(killer)
		end(false, "#%d of %d" % [left.size() + 1, FIGHTERS], "%d knockouts" % victim.kills)
	elif left.size() == 1 and left[0] == arena.player:
		end(true, "VICTORY", "%d knockouts" % arena.player.kills)

func _watch_someone_else(killer: Fighter) -> void:
	await get_tree().create_timer(1.8).timeout
	var left := arena.living()
	if is_inside_tree() and not left.is_empty():
		arena.camera.target = killer if is_instance_valid(killer) and killer.is_alive() else left[0]
