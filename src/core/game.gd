class_name Game
extends Node
## The top of the game: remembers the chosen hero and switches between the hub and other areas.

var chosen_hero: FighterData = Roster.heroes()[0]
var arena: Arena
var hud := Hud.new()
var _music := AudioStreamPlayer.new()

func _ready() -> void:
	Controls.register()
	add_child(hud)
	_start_music()
	enter(HubMode.new())

func _start_music() -> void:
	var song: AudioStreamWAV = load("res://assets/sfx/music.wav")
	song.loop_mode = AudioStreamWAV.LOOP_FORWARD
	song.loop_end = song.data.size() / 2
	_music.stream = song
	_music.volume_db = -16.0
	add_child(_music)
	_music.play()

## Leaves the current area and opens a new one with the given rules.
func enter(mode: GameMode) -> void:
	hud.show_loading(mode.title())
	await get_tree().process_frame
	await get_tree().process_frame
	if arena:
		arena.free()
	mode.hero = chosen_hero
	mode.travel_requested.connect(enter)
	mode.hero_chosen.connect(func(hero: FighterData) -> void: chosen_hero = hero)
	arena = Arena.create(mode)
	add_child(arena)
	hud.watch(arena)
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("ui_cancel"):
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	elif event is InputEventMouseButton and event.pressed:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	elif event.is_action_pressed("leave") and arena and not arena.mode is HubMode:
		enter(HubMode.new())
