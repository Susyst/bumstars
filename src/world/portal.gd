class_name Portal
extends Interactable
## A gate to another area. Walk into the light to travel.

const OPENING := Vector2(5.4, 6.7)
var destination := ""
var title := ""
var paint := "blue"

func _ready() -> void:
	var frame: Node3D = load("res://assets/props/gate.glb").instantiate()
	Surfaces.dress(frame)
	add_child(frame)
	add_child(_doorway())
	var sign_board := Screen.create(title, Vector2(7.0, 1.3), paint)
	sign_board.position = Vector3(0, 7.6, 1.2)
	add_child(sign_board)
	add_child(_trim())
	add_child(_walls())

func is_entered_by(fighter: Fighter) -> bool:
	var at := to_local(fighter.global_position)
	return absf(at.x) < OPENING.x * 0.6 and absf(at.z) < 1.2 and at.y < OPENING.y

func _doorway() -> MeshInstance3D:
	var noise := NoiseTexture2D.new()
	noise.seamless = true
	noise.width = 128
	noise.height = 128
	noise.noise = FastNoiseLite.new()
	var material := ShaderMaterial.new()
	material.shader = preload("res://shaders/doorway.gdshader")
	material.set_shader_parameter("color", Surfaces.color(paint))
	material.set_shader_parameter("noise", noise)
	var quad := QuadMesh.new()
	quad.size = OPENING
	var door := MeshInstance3D.new()
	door.mesh = quad
	door.material_override = material
	door.position = Vector3(0, OPENING.y * 0.5, -0.4)
	return door

## Coloured strips that show from far away which gate is which.
func _trim() -> MeshInstance3D:
	var builder := MeshBuilder.new()
	builder.use_paint(paint)
	for side: float in [-1.0, 1.0]:
		builder.box(Vector3(side * 4.0, 3.9, 1.28), Vector3(0.36, 3.4, 0.12))
		builder.box(Vector3(side * 5.2, 0.7, 0), Vector3(0.6, 0.35, 2.55))
	return builder.finish(Surfaces.painted(), false)

func _walls() -> StaticBody3D:
	var body := StaticBody3D.new()
	for box: Array in [[Vector3(2.6, 8, 2.6), Vector3(-4.1, 4, 0)], [Vector3(2.6, 8, 2.6), Vector3(4.1, 4, 0)], [Vector3(6, 8, 0.4), Vector3(0, 4, -1.2)]]:
		var form := BoxShape3D.new()
		form.size = box[0]
		var shape := CollisionShape3D.new()
		shape.shape = form
		shape.position = box[1]
		body.add_child(shape)
	return body
