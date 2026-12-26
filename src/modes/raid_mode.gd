class_name RaidMode
extends GameMode
## Co-op PvE: survive waves of rogue robots, then beat the Titan. Bots stand in for friends.

const HEROES_TEAM := 0
const MONSTER_COLOR := Color("a03a2a")
const BOSS_COLOR := Palette.DANGER
const ALLY_COLORS: Array[Color] = [Color("7fae5a"), Color("5a86ae")]
## [scrappers, gunners] in each wave.
const WAVES := [[4, 0], [4, 2], [6, 3]]
const REST_SECONDS := 4.0
const SPAWN_GAP := 0.35
var boss: Fighter
var _wave := 0
var _still_to_spawn := 0
var _enraged := false

func title() -> String:
	return "Sector 7"

func map_path() -> String:
	return "res://maps/street.json"

func begin() -> void:
	var spawns := arena.map.points("spawn")
	arena.spawn_player(hero, HEROES_TEAM, spawns[0])
	var others := Roster.heroes().filter(func(h: FighterData) -> bool: return h != hero)
	others.shuffle()
	for i in ALLY_COLORS.size():
		arena.spawn_fighter(others[i], HEROES_TEAM, spawns[i + 1], BotController.new(), ALLY_COLORS[i])
	arena.fighter_died.connect(_on_fighter_died)
	_start_next_wave()

func objective() -> String:
	if boss:
		return "Defeat the Titan"
	return "Wave %d of %d: %d enemies left" % [_wave, WAVES.size(), _monsters_left()]

func rally_point(fighter: Fighter) -> Vector3:
	return arena.player.global_position if fighter != arena.player and arena.player.is_alive() else Vector3.ZERO

func _monsters_left() -> int:
	return arena.living(MONSTERS).size() + _still_to_spawn

func _start_next_wave() -> void:
	_wave += 1
	announced.emit("WAVE %d" % _wave, MONSTER_COLOR)
	arena.effects.interface_sound("horn")
	await _spawn_group("scrapper", WAVES[_wave - 1][0])
	await _spawn_group("gunner", WAVES[_wave - 1][1])

func _spawn_group(id: String, count: int) -> void:
	_still_to_spawn += count
	for i in count:
		await get_tree().create_timer(SPAWN_GAP, false, true).timeout
		if not is_inside_tree():
			return
		_still_to_spawn -= 1
		_spawn_monster(id, MONSTER_COLOR)

func _spawn_monster(id: String, color: Color) -> Fighter:
	var at: Vector3 = arena.map.points("monster_spawn").pick_random()
	arena.effects.dust(at, 1.2)
	return arena.spawn_fighter(Roster.fighter(id), MONSTERS, at + Vector3(randf_range(-1.5, 1.5), 0.3, randf_range(-1.5, 1.5)), MonsterController.new(), color)

func _start_boss() -> void:
	announced.emit("THE TITAN IS HERE", BOSS_COLOR)
	arena.effects.interface_sound("horn", 0.0)
	boss = _spawn_monster("titan", BOSS_COLOR)
	boss.health.changed.connect(_on_boss_hurt)

## Second phase: at half health the boss speeds up and calls for help.
func _on_boss_hurt(_current: float, _maximum: float) -> void:
	if not _enraged and boss.health.fraction() < 0.5 and boss.is_alive():
		_enraged = true
		boss.boost_speed(1.4, INF)
		announced.emit("THE TITAN IS OVERHEATING", BOSS_COLOR)
		_spawn_group("scrapper", 4)

func _on_fighter_died(victim: Fighter, _killer: Fighter) -> void:
	if victim == boss:
		end(true, "TITAN DEFEATED", "%d knockouts" % arena.player.kills)
	elif victim.team == MONSTERS:
		_remove_later(victim)
		if randf() < 0.3:
			PowerCube.drop.call_deferred(arena, victim.global_position)
		_check_wave_cleared()
	elif victim == arena.player:
		end(false, "YOU FELL", "Wave %d" % _wave)

func _check_wave_cleared() -> void:
	if _monsters_left() > 0 or boss or is_over:
		return
	announced.emit("WAVE CLEARED", Palette.HIGHLIGHT)
	for fighter in arena.living(HEROES_TEAM):
		fighter.health.heal(fighter.health.maximum * 0.35)
	await get_tree().create_timer(REST_SECONDS, false, true).timeout
	if not is_inside_tree() or is_over:
		return
	if _wave < WAVES.size():
		_start_next_wave()
	else:
		_start_boss()

func _remove_later(monster: Fighter) -> void:
	await get_tree().create_timer(3.0, false, true).timeout
	if is_instance_valid(monster):
		arena.remove_fighter(monster)
