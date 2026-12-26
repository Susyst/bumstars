class_name BowString
extends Node3D
## The string of a bow and the arrow on it. Lives in the hand that holds the bow, where x points along the shot.

const THICKNESS := 0.012
const ARROW_REACH := 0.42
var arrow: PackedScene
var _tip := Vector3(-0.13, 0.66, 0)
var _halves: Array[MeshInstance3D] = []
var _arrow_model: Node3D

func _ready() -> void:
	for i in 2:
		var line := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(THICKNESS, 1.0, THICKNESS)
		line.mesh = box
		line.material_override = Surfaces.shining(Color("e8f4ff"))
		add_child(line)
		_halves.append(line)
	_arrow_model = arrow.instantiate()
	Surfaces.cover(_arrow_model, Surfaces.painted_scenery())
	_arrow_model.rotation.y = -PI * 0.5   # arrow models fly along -z
	add_child(_arrow_model)
	show_draw(0.0, false)

## Ties the string to the ends of this bow.
func fit(bow: Node3D) -> void:
	var mesh: MeshInstance3D = bow.find_children("*", "MeshInstance3D", true, false)[0]
	var box := mesh.get_aabb()
	_tip = Vector3(box.position.x + 0.03, box.end.y - 0.03, 0)

## Where the fingers hold the string.
func nock(pulled: float) -> Vector3:
	return Vector3(_tip.x - pulled, 0, 0)

func show_draw(pulled: float, has_arrow: bool) -> void:
	for i in 2:
		var end := _tip * Vector3(1, 1 if i == 0 else -1, 1)
		var line := nock(pulled) - end
		_halves[i].position = end + line * 0.5
		_halves[i].basis = Basis(Quaternion(Vector3.UP, line.normalized())) * Basis.from_scale(Vector3(1, line.length(), 1))
	_arrow_model.visible = has_arrow
	_arrow_model.position = nock(pulled) + Vector3.RIGHT * ARROW_REACH
