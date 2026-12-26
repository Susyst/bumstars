class_name Game
extends Node
## The top of the game: the title screen, making a character, and switching between the hub and other areas.

const SAVE_SECONDS := 1.0
var heroes: Array[HeroProfile] = SaveFile.load_heroes()
var hero: HeroProfile
var arena: Arena
var hud := Hud.new()
var _screen_layer := CanvasLayer.new()
var _menu: HeroMenu
var _hero_changed := false
var _travelling := false
var _scaler := ResolutionScaler.new()
var _music := AudioStreamPlayer.new()
var _save_timer := Timer.new()

func _ready() -> void:
	Controls.register()
	add_child(hud)
	_screen_layer.layer = 0
	add_child(_screen_layer)
	add_child(_scaler)
	_save_timer.one_shot = true
	_save_timer.timeout.connect(_save)
	add_child(_save_timer)
	_start_music()
	show_title()
	hud.reveal()

# --- Screens before the game ---

func show_title() -> void:
	var title := TitleScreen.new()
	title.heroes = heroes
	title.chosen.connect(play_as)
	title.new_wanted.connect(show_creator)
	title.delete_wanted.connect(func(unwanted: HeroProfile) -> void:
		heroes.erase(unwanted)
		_save())
	_show_screen(title)

func show_creator() -> void:
	var creator := CreatorScreen.new()
	creator.cancelled.connect(show_title)
	creator.created.connect(func(made: HeroProfile) -> void:
		heroes.append(made)
		_save()
		play_as(made))
	_show_screen(creator)

func play_as(chosen: HeroProfile) -> void:
	hero = chosen
	hero.changed.connect(_on_hero_changed)
	hero.levelled_up.connect(func(level: int) -> void:
		hud.announce("LEVEL %d!  +1 skill point" % level, Color("c49bff"))
		arena.effects.interface_sound("win"))
	enter(HubMode.new())

func _show_screen(screen: Control) -> void:
	MenuKit.clear(_screen_layer)
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	if screen:
		_screen_layer.add_child(screen)

# --- Travelling ---

## Leaves the current area and opens a new one with the given rules.
func enter(mode: GameMode) -> void:
	if _travelling:
		return
	_travelling = true
	close_menu()
	hud.show_loading(mode.title())
	await get_tree().process_frame
	await get_tree().process_frame
	MenuKit.clear(_screen_layer)
	if arena:
		arena.free()
	Dye.forget()
	mode.hero = hero
	mode.travel_requested.connect(enter)
	if mode is HubMode:
		(mode as HubMode).menu_requested.connect(open_menu)
	arena = Arena.create(mode)
	add_child(arena)
	await Rehearsal.start(arena).finished
	hud.watch(arena)
	_scaler.restart_measuring()
	_travelling = false
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

# --- The hero menu, only in the hub ---

func open_menu(tab: String) -> void:
	if _menu or _travelling:
		return
	_hero_changed = false
	_menu = HeroMenu.create(hero, tab)
	_menu.closed.connect(close_menu)
	_screen_layer.add_child(_menu)
	hud.set_parts_visible(false)
	_listen(false)
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func close_menu() -> void:
	if _menu == null:
		return
	_menu.queue_free()
	_menu = null
	hud.set_parts_visible(true)
	if _hero_changed and arena.player.is_alive():
		(arena.mode as HubMode).refresh_player()
	_listen(true)
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _listen(listening: bool) -> void:
	var controller := arena.player.controller as PlayerController
	if controller:
		controller.listening = listening

func _unhandled_input(event: InputEvent) -> void:
	if arena == null or _travelling or _menu:
		return
	if event.is_action_pressed("ui_cancel"):
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	elif event is InputEventMouseButton and event.pressed:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	elif event.is_action_pressed("leave"):
		enter(HubMode.new())
	elif arena.mode is HubMode:
		if event.is_action_pressed("interact"):
			(arena.mode as HubMode).interact()
		elif event.is_action_pressed("gear"):
			open_menu("gear")
		elif event.is_action_pressed("skills"):
			open_menu("skills")

# --- Saving and sound ---

func _on_hero_changed() -> void:
	_hero_changed = true
	_save_timer.start(SAVE_SECONDS)

func _save() -> void:
	SaveFile.store(heroes)

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST or what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		if hero:
			_save()

func _start_music() -> void:
	var song: AudioStreamWAV = load("res://assets/sfx/music.wav")
	song.loop_mode = AudioStreamWAV.LOOP_FORWARD
	song.loop_end = song.data.size() / 2
	_music.stream = song
	_music.volume_db = -16.0
	add_child(_music)
	_music.play()
