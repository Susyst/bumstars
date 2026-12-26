extends SceneTree
## Plays free-for-all matches between bots at high speed and prints how well each character does.
## Run: godot --headless --path . -s tools/balance.gd -- <matches> [seed]
## A fair character finishes at 0.50 on average (0 is always last, 1 is always first).

const SPEED := 10.0
var _scores := {}
var _wins := {}
var _damage := {}

func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	seed(int(args[1]) if args.size() > 1 else 1)
	Controls.register()
	Engine.max_physics_steps_per_frame = 64
	for i in int(args[0]) if args.size() > 0 else 4:
		await _play(i)
	for id: String in _scores:
		var list: Array = _scores[id]
		print("%s score %.3f games %d wins %d damage %d" % [id, list.reduce(func(a: float, b: float) -> float: return a + b, 0.0) / list.size(), list.size(), _wins.get(id, 0), _damage.get(id, 0.0) / list.size()])
	quit()

func _play(number: int) -> void:
	var mode := FreeForAllMode.new()
	mode.hero = Roster.heroes()[number % Roster.HERO_IDS.size()]
	var arena := Arena.create(mode)
	root.add_child(arena)
	await process_frame
	arena.player.set_controller(BotController.new())
	for fighter in arena.fighters:
		fighter.took_damage.connect(func(amount: float, source: Fighter) -> void:
			if source:
				_damage[source.data.display_name] = _damage.get(source.data.display_name, 0.0) + amount)
	arena.fighter_died.connect(func(victim: Fighter, _killer: Fighter) -> void: _note(victim, 1.0 - arena.living().size() / (FreeForAllMode.FIGHTERS - 1.0)))
	Engine.time_scale = SPEED
	while arena.living().size() > 1:
		await physics_frame
	Engine.time_scale = 1.0
	if not arena.living().is_empty():
		var winner := arena.living()[0]
		_note(winner, 1.0)
		_wins[winner.data.display_name] = _wins.get(winner.data.display_name, 0) + 1
	arena.queue_free()
	await process_frame

func _note(fighter: Fighter, score: float) -> void:
	_scores.get_or_add(fighter.data.display_name, []).append(score)
