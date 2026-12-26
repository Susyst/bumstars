class_name HeroPreview
extends SubViewportContainer
## A small stage that shows a character. Drag to turn them around.

const DRAG_SPEED := 0.01
var _view := SubViewport.new()
var _camera := Camera3D.new()
var _body: FighterVisual
var _turn := 0.0
## Moves the character sideways on the picture, for screens with a panel over one half.
var shift := 0.0

func _ready() -> void:
	stretch = true
	_view.own_world_3d = true
	_view.msaa_3d = Viewport.MSAA_4X
	add_child(_view)
	_view.add_child(Atmosphere.new())
	var ground := MeshBuilder.new()
	ground.disc(Vector3.ZERO, 0.0, 40.0)
	_view.add_child(ground.finish(Surfaces.tiled("concrete", 2.5, "concrete_dark"), false))
	var pad: Node3D = load("res://assets/props/hero_pad.glb").instantiate()
	Surfaces.dress(pad)
	_view.add_child(pad)
	_camera.fov = 34.0
	_camera.position = Vector3(shift, 1.75, 5.6)
	_view.add_child(_camera)

func display(data: FighterData) -> void:
	if _body:
		_body.queue_free()
	_body = FighterVisual.create(data)
	_body.position.y = 0.42
	_body.rotation.y = _turn
	_view.add_child(_body)

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_LEFT and _body:
		_turn += event.relative.x * DRAG_SPEED
		_body.rotation.y = _turn
