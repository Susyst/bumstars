extends Node
## Saves pictures of an area while bots play. Needs a display.
## Run: godot --path . tools/screenshot.tscn -- <hub|arena|raid> <output folder> <seconds,seconds,...> [hero]

var _modes := {"hub": HubMode, "arena": FreeForAllMode, "raid": RaidMode}
var _arena: Arena
var _area := ""
var _elapsed := 0.0

func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	_area = args[0]
	Controls.register()
	var mode: GameMode = _modes[_area].new()
	mode.hero = Roster.fighter(args[3] if args.size() > 3 else "rook")
	var hud := Hud.new()
	add_child(hud)
	_arena = Arena.create(mode)
	add_child(_arena)
	hud.watch(_arena)
	if _area != "hub":
		_arena.player.set_controller(BotController.new())
	for moment in args[2].split(","):
		while _elapsed < float(moment):
			await get_tree().process_frame
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s/%s_%s.png" % [args[1], _area, moment])
	get_tree().quit()

func _physics_process(delta: float) -> void:
	_elapsed += delta
	var aim := _arena.player.command.aim_point - _arena.player.global_position
	if _area != "hub" and aim.length() > 1.0:
		_arena.camera.yaw = lerp_angle(_arena.camera.yaw, atan2(-aim.x, -aim.z), 0.06)
