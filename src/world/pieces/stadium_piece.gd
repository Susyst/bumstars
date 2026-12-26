class_name StadiumPiece
extends MapPiece
## Round stands for a rooftop arena: a padded wall, rows of seats full of fans, video screens and floodlights.

const ROWS := 7
const ROW_DEPTH := 1.4
const ROW_HEIGHT := 0.85
const WALL_HEIGHT := 3.2
const SECTIONS := 6
const FANS_PER_METER := 0.85
const FAN_PAINTS := ["orange", "teal", "pink", "yellow", "blue", "white", "purple", "red", "lime"]
var _inner := 28.0
var _random := RandomNumberGenerator.new()

func build() -> void:
	_inner = number("radius", 28.0)
	_random.seed = map.noise.seed
	map.solids.add_child(_wall())
	map.add_child(_stands())
	_add_crowd("spectator_calm")
	_add_crowd("spectator_cheering")
	for i in 4:
		_add_screen(TAU * (i + 0.5) / 4.0)
		_add_floodlight(TAU * i / 4.0 + 0.2)

func _back() -> float:
	return _inner + 0.8 + ROWS * ROW_DEPTH

func _seat_height(row: int) -> float:
	return WALL_HEIGHT - 0.7 + row * ROW_HEIGHT

func _wall() -> MeshInstance3D:
	var builder := MeshBuilder.new()
	for i in 24:
		builder.use_paint("blue" if i % 2 else "white")
		builder.arc(PackedVector2Array([Vector2(_inner, -2), Vector2(_inner, WALL_HEIGHT - 0.3), Vector2(_inner + 0.8, WALL_HEIGHT - 0.3), Vector2(_inner + 0.8, -2)]), TAU * i / 24.0, TAU * (i + 1) / 24.0, 4)
	builder.use_paint("orange")
	builder.arc(PackedVector2Array([Vector2(_inner - 0.15, WALL_HEIGHT - 0.35), Vector2(_inner - 0.15, WALL_HEIGHT), Vector2(_inner + 0.85, WALL_HEIGHT), Vector2(_inner + 0.85, WALL_HEIGHT - 0.35)]), 0.0, TAU, 96)
	builder.use_paint("glow_blue")
	builder.arc(PackedVector2Array([Vector2(_inner - 0.06, 0.25), Vector2(_inner - 0.06, 0.45), Vector2(_inner + 0.1, 0.45), Vector2(_inner + 0.1, 0.25)]), 0.0, TAU, 96)
	return builder.finish(Surfaces.painted_scenery(), true)

func _stands() -> MeshInstance3D:
	var builder := MeshBuilder.new()
	for section in SECTIONS:
		var gap := 0.035   # aisles between the sections
		builder.use_paint("light_grey" if section % 2 else "sky")
		builder.arc(_seats_outline(), TAU * section / SECTIONS + gap, TAU * (section + 1) / SECTIONS - gap, 16)
	builder.use_paint("white")
	builder.arc(PackedVector2Array([Vector2(_back(), -3), Vector2(_back(), _seat_height(ROWS) + 1.6), Vector2(_back() + 1.2, _seat_height(ROWS) + 1.6), Vector2(_back() + 1.2, -3)]), 0.0, TAU, 96)
	builder.use_paint("orange")
	builder.arc(PackedVector2Array([Vector2(_back() - 0.1, _seat_height(ROWS) + 1.6), Vector2(_back() - 0.1, _seat_height(ROWS) + 2.0), Vector2(_back() + 1.3, _seat_height(ROWS) + 2.0), Vector2(_back() + 1.3, _seat_height(ROWS) + 1.6)]), 0.0, TAU, 96)
	builder.use_paint("concrete_dark")
	builder.arc(PackedVector2Array([Vector2(_inner + 0.7, -3), Vector2(_inner + 0.7, _seat_height(0) - 0.1), Vector2(_back(), _seat_height(0) - 0.1), Vector2(_back(), -3)]), 0.0, TAU, 72)
	return builder.finish(Surfaces.painted_scenery(), false)

func _seats_outline() -> PackedVector2Array:
	var outline := PackedVector2Array([Vector2(_inner + 0.8, _seat_height(0) - 0.6)])
	for row in ROWS:
		outline.append(Vector2(_inner + 0.8 + row * ROW_DEPTH, _seat_height(row)))
		outline.append(Vector2(_inner + 0.8 + (row + 1) * ROW_DEPTH, _seat_height(row)))
	outline.append(Vector2(_back(), _seat_height(0) - 0.6))
	return outline

func _add_screen(angle: float) -> void:
	var screen := Screen.create(["BUMSTARS", "LAST ONE\nSTANDING", "SKYLINE\nARENA", "MAKE\nSOME NOISE"][int(angle)  % 4], Vector2(11, 5), ["pink", "blue", "purple", "teal"][int(angle) % 4])
	var frame := MeshBuilder.new()
	frame.use_paint("white")
	frame.box(Vector3(0, 0, -0.4), Vector3(12, 6, 0.7))
	frame.use_paint("dark_steel")
	for x: float in [-4.0, 4.0]:
		frame.box(Vector3(x, -5.0, -0.5), Vector3(0.6, 6, 0.6))
	screen.add_child(frame.finish(Surfaces.painted(), false))
	_put(screen, angle, _back() + 0.8, _seat_height(ROWS) + 6.0)

func _add_floodlight(angle: float) -> void:
	var light: Node3D = load("res://assets/props/floodlight.glb").instantiate()
	Surfaces.dress(light)
	_put(light, angle, _back() + 0.6, _seat_height(ROWS))

## Places something on the ring so that it faces the middle.
func _put(node: Node3D, angle: float, distance: float, height: float) -> void:
	node.position = Vector3(cos(angle) * distance, height, sin(angle) * distance)
	node.rotation.y = -angle - PI * 0.5
	map.add_child(node)

func _add_crowd(model_name: String) -> void:
	var spots: Array[Transform3D] = []
	for row in ROWS:
		var distance := _inner + 1.55 + row * ROW_DEPTH
		var seats := int(TAU * distance * FANS_PER_METER)
		for seat in seats:
			var angle := TAU * (seat + _random.randf() * 0.4) / seats
			var in_aisle := absf(wrapf(angle, 0.0, TAU / SECTIONS) - TAU / SECTIONS * 0.5) > TAU / SECTIONS * 0.5 - 0.06
			if _random.randf() < 0.4 and not in_aisle:
				var turn := Basis(Vector3.UP, -angle - PI * 0.5 + _random.randf_range(-0.3, 0.3))
				spots.append(Transform3D(turn.scaled(Vector3.ONE * _random.randf_range(0.95, 1.15)), Vector3(cos(angle) * distance, _seat_height(row), sin(angle) * distance)))
	var model: Node3D = load("res://assets/props/%s.glb" % model_name).instantiate()
	var crowd := MultiMesh.new()
	crowd.transform_format = MultiMesh.TRANSFORM_3D
	crowd.use_colors = true   # custom data arrives empty in the browser renderer without this
	crowd.use_custom_data = true
	crowd.mesh = (model.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D).mesh
	crowd.instance_count = spots.size()
	for i in spots.size():
		var shirt := Surfaces.color(FAN_PAINTS[_random.randi() % FAN_PAINTS.size()]).srgb_to_linear()
		crowd.set_instance_transform(i, spots[i])
		crowd.set_instance_color(i, Color.WHITE)
		crowd.set_instance_custom_data(i, Color(shirt, _random.randf()))
	model.free()
	var node := MultiMeshInstance3D.new()
	node.multimesh = crowd
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var material := ShaderMaterial.new()
	material.shader = preload("res://shaders/crowd.gdshader")
	material.set_shader_parameter("shirt_surface", Surfaces.surface("shirt"))
	node.material_override = material
	map.add_child(node)
