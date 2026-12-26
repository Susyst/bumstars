class_name CharacterPicker
extends Node3D
## The first screen: everyone stands in a row and the player clicks who they want to be. That choice is for good.

signal picked(character: FighterData)

const GAP := 2.6
const PAD_HEIGHT := 0.42
const TURN := 0.45
var highlighted := 0
var characters: Array[FighterData] = Roster.heroes()
var _bodies: Array[FighterVisual] = []
var _camera := Camera3D.new()
var _light := MeshInstance3D.new()
var _done := false

func _ready() -> void:
	add_child(Atmosphere.new())
	var floor_disc := MeshBuilder.new()
	floor_disc.use_paint("concrete")
	floor_disc.disc(Vector3.ZERO, 0.0, 40.0)
	add_child(floor_disc.finish(Surfaces.tiled("concrete", 2.5, "concrete_dark"), false))
	for i in characters.size():
		_add_character(i)
	_add_spotlight()
	_camera.position = Vector3(0, 1.75, 6.4)
	_camera.fov = 50.0
	add_child(_camera)
	_camera.make_current()
	var words := CharacterPickerCanvas.new()
	words.picker = self
	var layer := CanvasLayer.new()
	layer.add_child(words)
	add_child(layer)
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func place_of(index: int) -> Vector3:
	return Vector3((index - (characters.size() - 1) * 0.5) * GAP, 0, 0)

func screen_x(index: int) -> float:
	return _camera.unproject_position(place_of(index) + Vector3.UP).x

func _add_character(index: int) -> void:
	var pad: Node3D = load("res://assets/props/hero_pad.glb").instantiate()
	Surfaces.dress(pad)
	pad.position = place_of(index)
	pad.scale = Vector3(0.82, 1, 0.82)
	add_child(pad)
	var body := FighterVisual.create(characters[index])
	body.position = place_of(index) + Vector3.UP * PAD_HEIGHT
	add_child(body)
	_bodies.append(body)

func _add_spotlight() -> void:
	var ring := TorusMesh.new()
	ring.inner_radius = 0.98
	ring.outer_radius = 1.1
	_light.mesh = ring
	_light.material_override = Surfaces.shining(Palette.HIGHLIGHT)
	add_child(_light)

func _process(delta: float) -> void:
	_light.position = _light.position.lerp(place_of(highlighted) + Vector3.UP * (PAD_HEIGHT + 0.03), 1.0 - exp(-14.0 * delta))
	for i in _bodies.size():
		var wanted := sin(Time.get_ticks_msec() * 0.001) * TURN if i == highlighted else 0.0
		_bodies[i].rotation.y = lerp_angle(_bodies[i].rotation.y, wanted, 1.0 - exp(-8.0 * delta))

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouse:
		highlighted = _nearest_to(event.position.x)
	if event.is_action_pressed("move_left"):
		highlighted = maxi(highlighted - 1, 0)
	elif event.is_action_pressed("move_right"):
		highlighted = mini(highlighted + 1, characters.size() - 1)
	elif (event.is_action_pressed("attack") or event.is_action_pressed("jump")) and not _done:
		_done = true
		picked.emit(characters[highlighted])

func _nearest_to(x: float) -> int:
	var order := range(characters.size())
	order.sort_custom(func(a: int, b: int) -> bool: return absf(screen_x(a) - x) < absf(screen_x(b) - x))
	return order[0]
