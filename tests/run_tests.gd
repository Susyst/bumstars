extends SceneTree
## Headless checks. Run: godot --headless --path . -s tests/run_tests.gd [-- name of one test]

const TESTS := ["test_data_files", "test_shaders", "test_maps_build", "test_gates", "test_combat_rules", "test_boulder", "test_free_for_all", "test_raid"]
var _failures := 0

func _initialize() -> void:
	Controls.register()
	var only := OS.get_cmdline_user_args()
	for test: String in TESTS:
		if only.is_empty() or test in only:
			print("--- ", test)
			await call(test)
	print("FAILED: %d" % _failures if _failures else "ALL PASSED")
	quit(1 if _failures else 0)

func check(condition: bool, what: String) -> void:
	print("  ok    " if condition else "  FAIL  ", what)
	if not condition:
		_failures += 1

func open(mode: GameMode) -> Arena:
	mode.hero = Roster.heroes()[0]
	var arena := Arena.create(mode)
	root.add_child(arena)
	await wait(0.3)
	return arena

func wait(seconds: float) -> void:
	await create_timer(seconds, true, true).timeout

func close(arena: Arena) -> void:
	arena.queue_free()
	await process_frame

## Hands the player's body to a bot, so a whole match can play itself.
func autopilot(arena: Arena) -> void:
	arena.player.set_controller(BotController.new())

func test_data_files() -> void:
	for id: String in Roster.HERO_IDS + ["scrapper", "gunner", "titan"]:
		var data := Roster.fighter(id)
		check(data != null and data.model != null and data.weapon != null and data.weapon.prop != null, id + " loads with a model and weapon")
		var player: AnimationPlayer = FighterVisual.LIBRARY.instantiate().find_child("AnimationPlayer", true, false)
		check(data.weapon.animations.all(player.has_animation), id + " has its attack animations")
		check(player.has_animation(data.weapon.stance) and (data.weapon.run == "" or player.has_animation(data.weapon.run)), id + " can stand and run with its weapon")

## The compiler only reports a broken shader once something asks for its settings.
func test_shaders() -> void:
	for file in DirAccess.get_files_at("res://shaders"):
		if file.ends_with(".gdshader"):
			var shader: Shader = load("res://shaders/" + file)
			check(not shader.get_shader_uniform_list().is_empty(), file + " compiles")

func test_maps_build() -> void:
	for mode: GameMode in [HubMode.new(), FreeForAllMode.new(), RaidMode.new()]:
		var arena := await open(mode)
		await wait(1.0)
		check(arena.player.is_on_floor(), mode.title() + ": player stands on the ground at %s" % arena.player.global_position.snapped(Vector3.ONE * 0.1))
		var map := arena.get_world_3d().navigation_map
		var path := NavigationServer3D.map_get_path(map, arena.player.global_position, Vector3(0, 0, -11), true)
		check(path.size() > 1 and path[-1].distance_to(Vector3(0, 0, -11)) < 3.0, mode.title() + ": bots can walk across the map")
		await close(arena)

## Really walks into each gate, instead of trusting that the map holds one.
func test_gates() -> void:
	for destination: String in ["arena", "raid"]:
		var arena := await open(HubMode.new())
		var opened: Array[GameMode] = []
		arena.mode.travel_requested.connect(func(mode: GameMode) -> void: opened.append(mode))
		var gates := arena.map.find_all(Portal).filter(func(gate: Portal) -> bool: return gate.destination == destination)
		check(gates.size() == 1, "the hub has a gate to the " + destination)
		var gate: Portal = gates[0]
		arena.player.set_controller(FighterController.new())
		arena.player.global_position = gate.to_global(Vector3(0.8, 0.3, 5.0))
		arena.player.command.move = -gate.global_basis.z
		await wait(1.5)
		check(opened.size() == 1 and (opened[0] is RaidMode) == (destination == "raid"), "walking into it opens the " + destination)
		await close(arena)

func test_combat_rules() -> void:
	var arena := await open(RaidMode.new())
	var player := arena.player
	var ally := arena.living(RaidMode.HEROES_TEAM)[1]
	var foe := arena.spawn_fighter(Roster.fighter("scrapper"), GameMode.MONSTERS, player.global_position + Vector3(0, 0, -1.8), FighterController.new(), Color.RED)
	for bot in arena.living(RaidMode.HEROES_TEAM).slice(1):
		bot.set_controller(FighterController.new())
	ally.take_hit(Hit.new(10, player, ally.chest_position()))
	check(ally.health.fraction() == 1.0, "allies can't hurt each other")
	foe.take_hit(Hit.new(10, player, foe.chest_position()))
	check(foe.health.current == 35.0, "enemies take damage")
	var before := player.health.maximum
	player.collect_cube()
	check(player.health.maximum > before and player.damage_multiplier() > 1.0, "power cubes add health and damage")
	player.set_controller(FighterController.new())
	player.command.aim_point = foe.chest_position()
	player.command.attack = true
	await wait(1.2)
	check(not foe.is_alive(), "sword attack breaks a scrapper")
	check(player.kills == 1, "the kill is counted")
	await close(arena)

func test_boulder() -> void:
	var arena := await open(RaidMode.new())
	var rock: Boulder = arena.map.solids.get_children().filter(func(n: Node) -> bool: return n is Boulder)[0]
	if rock is VoxelBoulder:
		var top := arena.ground_below(rock.global_position + Vector3.UP * 12.0)
		rock.carve(top, 1.5)
		await wait(0.2)
		check(arena.ground_below(rock.global_position + Vector3.UP * 12.0).y < top.y - 0.8, "digging lowers the rock where it was hit")
	await close(arena)

func test_free_for_all() -> void:
	var arena := await open(FreeForAllMode.new())
	autopilot(arena)
	var result := {}
	arena.mode.finished.connect(func(won: bool, headline: String, _d: String) -> void: result.merge({"won": won, "text": headline}))
	var time := 0.0
	while result.is_empty() and time < 170.0:
		await wait(1.0)
		time += 1.0
	check(not result.is_empty(), "match finishes by itself after %d s: %s" % [time, result])
	await close(arena)

func test_raid() -> void:
	var arena := await open(RaidMode.new())
	autopilot(arena)
	arena.player.health.setup(100000.0)
	var result := {}
	var boss_seen := false
	arena.mode.finished.connect(func(won: bool, headline: String, _d: String) -> void: result.merge({"won": won, "text": headline}))
	var time := 0.0
	while result.is_empty() and time < 300.0:
		await wait(1.0)
		time += 1.0
		boss_seen = boss_seen or (arena.mode as RaidMode).boss != null
	check(boss_seen, "all waves can be cleared and the boss appears")
	check(result.get("won", false), "boss can be beaten after %d s: %s" % [time, result])
	await close(arena)
