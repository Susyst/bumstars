extends Node
## Saves pictures of an area while bots play. Needs a display.
## Run: godot --path . tools/screenshot.tscn -- <hub or a name from data/places.json> <output folder> <seconds,seconds,...> [weapon]
## Or a screen: title, creator, gear, skills or look. A place followed by @x,y,z,yaw,pitch is shown from that spot.

const SCREENS := ["title", "creator", "gear", "skills", "look"]
var _spot := PackedStringArray()
var _arena: Arena
var _area := ""
var _elapsed := 0.0

func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	_area = args[0].get_slice("@", 0)
	if args[0].contains("@"):
		_spot = args[0].get_slice("@", 1).split(",")
	Controls.register()
	var hero := sample_hero(args[3] if args.size() > 3 else "energy_sword")
	if _area in SCREENS:
		_show_screen(hero)
		await _take_pictures(args[1], args[2])
		return
	var mode: GameMode = HubMode.new() if _area == "hub" else Places.open(_area)
	mode.hero = hero
	var hud := Hud.new()
	add_child(hud)
	_arena = Arena.create(mode)
	add_child(_arena)
	hud.watch(_arena)
	if _area != "hub":
		_arena.player.set_controller(BotController.new())
	await _take_pictures(args[1], args[2])

## Someone who has played for a while, so that every screen has something to show.
static func sample_hero(weapon: String) -> HeroProfile:
	var hero := HeroProfile.create("Sample", Look.random(), weapon)
	hero.gain_xp(1500)
	for skill: String in ["sharp", "sharp", "eye", "rush", "tough", "light", "tumble"]:
		hero.learn(skill)
	hero.collect_scrap(180)
	for i in 9:
		hero.collect(GearItem.roll(hero.level, 1.0, i % 4))
	return hero

func _show_screen(hero: HeroProfile) -> void:
	var screen: Control
	if _area == "title":
		screen = TitleScreen.new()
		screen.heroes.assign([hero, sample_hero("rocket_hammer")])
	elif _area == "creator":
		screen = CreatorScreen.new()
	else:
		screen = HeroMenu.create(hero, _area)
	add_child(screen)

func _take_pictures(folder: String, moments: String) -> void:
	for moment in moments.split(","):
		while _elapsed < float(moment):
			await get_tree().process_frame
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s/%s_%s.png" % [folder, _area, moment])
	get_tree().quit()

func _physics_process(delta: float) -> void:
	_elapsed += delta
	if _arena == null:
		return
	if _spot.size() == 5:
		_arena.camera.target = null
		_arena.camera.global_transform = Transform3D(Basis.from_euler(Vector3(deg_to_rad(float(_spot[4])), deg_to_rad(float(_spot[3])), 0)), Vector3(float(_spot[0]), float(_spot[1]), float(_spot[2])))
		return
	var aim := _arena.player.command.aim_point - _arena.player.global_position
	if _area != "hub" and aim.length() > 1.0:
		_arena.camera.yaw = lerp_angle(_arena.camera.yaw, atan2(-aim.x, -aim.z), 0.06)
