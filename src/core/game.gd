class_name Game
extends Node
## The top of the game: remembers the chosen character and switches between the hub and other areas.

var character: FighterData
var arena: Arena
var _travelling := false
var hud := Hud.new()
var _scaler := ResolutionScaler.new()
var _music := AudioStreamPlayer.new()

func _ready() -> void:
	Controls.register()
	add_child(hud)
	add_child(_scaler)
	_start_music()
	_choose_character()

func _choose_character() -> void:
	var picker := CharacterPicker.new()
	picker.picked.connect(func(choice: FighterData) -> void:
		character = choice
		picker.queue_free()
		enter(HubMode.new()))
	add_child(picker)
	hud.reveal()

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
	if _travelling:
		return
	_travelling = true
	hud.show_loading(mode.title())
	await get_tree().process_frame
	await get_tree().process_frame
	if arena:
		arena.free()
	mode.hero = character
	mode.travel_requested.connect(enter)
	arena = Arena.create(mode)
	add_child(arena)
	await Rehearsal.start(arena).finished
	hud.watch(arena)
	_scaler.restart_measuring()
	_travelling = false
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("ui_cancel"):
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	elif arena and event is InputEventMouseButton and event.pressed:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	elif event.is_action_pressed("leave") and arena and not arena.mode is HubMode:
		enter(HubMode.new())
