class_name FreeForAllMode
extends GameMode
## Short PvP match: everyone for themselves, last one standing wins. Bots fill the empty spots.

## Points of [seconds, share of the map's radius].
const STORM_SCHEDULE := [[0.0, 1.05], [45.0, 1.05], [100.0, 0.5], [145.0, 0.22], [185.0, 0.01]]
const KNOCKOUT_XP := 25
const PLACE_XP := 14
const WIN_XP := 80
const RIVAL_COLORS: Array[Color] = [Color("c0392b"), Color("d07a2c"), Color("8a5aa8"), Color("d0b23c"), Color("4a86b0"), Color("3f9e6e"), Color("c45a8a"), Color("7f8c2f"), Color("a0522d"), Color("2f8f9e"), Color("9b4fc0")]
var twist := {}
var _time := 0.0

func begin() -> void:
	_choose_twist()
	var spawns := arena.map.points("spawn").duplicate()
	spawns.shuffle()
	arena.spawn_player(0, spawns[0])
	var names: Array = Tables.read("looks").names.duplicate()
	names.shuffle()
	names.erase(hero.hero_name)
	var weapons := _mixed_weapons()
	for i in range(1, fighter_count()):
		var bot := arena.spawn_fighter(Roster.rival(weapons[i - 1], hero.level), i, spawns[i], BotController.new(), RIVAL_COLORS[i - 1])
		bot.display_name = names[i]
	arena.storm = Storm.create(arena, _storm_schedule())
	arena.add_child(arena.storm)
	arena.fighter_died.connect(_on_fighter_died)
	arena.effects.interface_sound("horn")
	announced.emit("%s: %s" % [twist.name, twist.note] if twist.has("stats") or twist.has("gravity") or twist.has("cubes") else "FIGHT!", Palette.HIGHLIGHT)

func fighter_count() -> int:
	return int(place.fighters)

func _choose_twist() -> void:
	if twist.is_empty():
		twist = Tables.read("twists").twists.pick_random()
	arena.shared_bonuses = twist.get("stats", {})
	arena.gravity = twist.get("gravity", 1.0)
	arena.cubes_per_crate = int(twist.get("cubes", 1))

func _storm_schedule() -> Array:
	return STORM_SCHEDULE.map(func(point: Array) -> Array: return [point[0], point[1] * arena.map.radius])

## Every weapon is in the match about equally often, counting the player's.
func _mixed_weapons() -> Array:
	var weapons := []
	while weapons.size() < fighter_count():
		weapons.append_array(Roster.weapon_ids())
	weapons.erase(hero.worn.weapon.kind)
	weapons.shuffle()
	return weapons

func objective() -> String:
	return "%d fighters left   |   %s" % [arena.living().size(), twist.name]

func clock() -> String:
	return format_time(STORM_SCHEDULE[-1][0] - _time)

func _physics_process(delta: float) -> void:
	var before := _time
	_time += delta
	if before < STORM_SCHEDULE[1][0] and _time >= STORM_SCHEDULE[1][0]:
		announced.emit("THE ENERGY WALL IS CLOSING", Palette.DANGER)
		arena.effects.interface_sound("horn")

func _on_fighter_died(victim: Fighter, killer: Fighter) -> void:
	_spill_cubes(victim)
	if killer == arena.player and not is_over:
		earn(KNOCKOUT_XP, 3)
	announced.emit("%s took out %s" % [killer.display_name, victim.display_name] if killer else "%s fell" % victim.display_name, victim.accent)
	var left := arena.living()
	if victim == arena.player:
		_watch_someone_else(killer)
		earn((fighter_count() - left.size() - 1) * PLACE_XP, 5)
		if left.size() < fighter_count() / 2:
			find_item(roll_item())
		end(false, "#%d of %d" % [left.size() + 1, fighter_count()], "%d knockouts" % victim.kills)
	elif left.size() == 1 and left[0] == arena.player:
		earn(fighter_count() * PLACE_XP + WIN_XP, 20)
		find_item(roll_item(1))
		end(true, "VICTORY", "%d knockouts" % arena.player.kills)

## Everything the victim carried falls out, plus one.
func _spill_cubes(victim: Fighter) -> void:
	var kinds := [PowerCube.random_kind()]
	for kind: String in victim.cubes:
		for i in victim.cubes[kind]:
			kinds.append(kind)
	for kind: String in kinds:
		PowerCube.drop.call_deferred(arena, victim.global_position + Vector3(randf_range(-1.4, 1.4), 0, randf_range(-1.4, 1.4)), kind)

func _watch_someone_else(killer: Fighter) -> void:
	await get_tree().create_timer(1.8).timeout
	var left := arena.living()
	if is_inside_tree() and not left.is_empty():
		arena.camera.target = killer if is_instance_valid(killer) and killer.is_alive() else left[0]
