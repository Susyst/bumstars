class_name FollowCamera
extends Camera3D
## Third-person, over-the-shoulder camera. Also works out what the crosshair is pointing at.

const DISTANCE := 5.4
const SHOULDER := 0.9
const HEIGHT := 2.1
const MOUSE_SPEED := 0.0026
const PAD_SPEED := 2.8
const AIM_RANGE := 80.0

var target: Fighter
var yaw := 0.0
var pitch := -0.18
var _shake := 0.0

func _ready() -> void:
	fov = 72.0
	far = 600.0

func shake(strength: float) -> void:
	_shake = minf(_shake + strength, 0.7)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		_turn(-event.relative * MOUSE_SPEED)

func _turn(amount: Vector2) -> void:
	yaw = wrapf(yaw + amount.x, -PI, PI)
	pitch = clampf(pitch + amount.y, -1.25, 0.7)

func _physics_process(delta: float) -> void:
	var stick := Vector2(Input.get_joy_axis(0, JOY_AXIS_RIGHT_X), Input.get_joy_axis(0, JOY_AXIS_RIGHT_Y))
	if stick.length() > 0.2:
		_turn(-stick * PAD_SPEED * delta)
	if not is_instance_valid(target):
		return
	basis = Basis.from_euler(Vector3(pitch, yaw, 0))
	var pivot := target.global_position + Vector3.UP * HEIGHT
	var wanted := pivot + basis.x * SHOULDER + basis.z * DISTANCE
	global_position = _pull_in_front_of_walls(pivot, wanted)
	_shake = move_toward(_shake, 0.0, delta * 1.6)
	# Two crossed waves feel like a jolt. Random offsets would only buzz.
	var time := Time.get_ticks_msec() * 0.03
	h_offset = sin(time * 1.7) * _shake * _shake
	v_offset = sin(time * 2.3) * _shake * _shake

func _pull_in_front_of_walls(from: Vector3, to: Vector3) -> Vector3:
	var hit := _ray(from, to, Layers.WORLD)
	return hit.position + (from - to).normalized() * 0.3 if hit else to

func aim_point() -> Vector3:
	var forward := -global_basis.z
	# Start level with the fighter, so things between the camera and the fighter are ignored.
	var start := global_position + forward * DISTANCE
	var hit := _ray(start, start + forward * AIM_RANGE, Layers.WORLD | Layers.FIGHTERS)
	return hit.position if hit else start + forward * AIM_RANGE

func _ray(from: Vector3, to: Vector3, mask: int) -> Dictionary:
	var query := PhysicsRayQueryParameters3D.create(from, to, mask)
	if is_instance_valid(target):
		query.exclude = [target.get_rid()]
	return get_world_3d().direct_space_state.intersect_ray(query)
