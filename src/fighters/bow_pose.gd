class_name BowPose
extends WeaponPose
## Raises a bow, draws the string back to the cheek and lets go. The bow hangs low again after a quiet moment.

const RAISE_SPEED := 9.0
const LOWER_SPEED := 3.0
const STAY_UP_SECONDS := 1.6
const TWIST := 0.75
const DRAW_LENGTH := 0.5
## The part of the time before the shot that goes into drawing. The rest is holding it.
const DRAW_SHARE := 0.8
var _raised := 0.0
var _since_attack := 100.0
var _windup := 0.2
var _string := BowString.new()

func _ready() -> void:
	_string.arrow = data.projectile
	for grip: BoneAttachment3D in get_skeleton().find_children("*", "BoneAttachment3D", false, false):
		if grip.bone_name == "grip_l":
			_string.fit(grip.get_child(0))
			grip.add_child(_string)

func attack(duration: float) -> void:
	_since_attack = 0.0
	_windup = duration * data.windup / data.seconds_per_attack

func _process(delta: float) -> void:
	_since_attack += delta
	var up := _since_attack < STAY_UP_SECONDS
	_raised = move_toward(_raised, 1.0 if up else 0.0, delta * (RAISE_SPEED if up else LOWER_SPEED))
	_string.show_draw(_draw() * DRAW_LENGTH, _since_attack < _windup)

func _draw() -> float:
	return smoothstep(0.0, _windup * DRAW_SHARE, _since_attack) if _since_attack < _windup else 0.0

func _process_modification() -> void:
	if _raised <= 0.0:
		return
	var skeleton := get_skeleton()
	_twist_chest(skeleton)
	var aim := Basis(Vector3.RIGHT, -pitch)
	# Held items have x along the shot and y up.
	var grip := aim * Basis(Vector3.BACK, Vector3.UP, Vector3.LEFT)
	var shoulder := skeleton.get_bone_global_pose(skeleton.find_bone("upperarm_l")).origin
	reach(skeleton, "l", shoulder + aim * Vector3(-0.1, 0.02, 0.54), Vector3(0.6, -1.0, 0.0), grip * _grip_in_hand(skeleton, "l").inverse(), _raised)
	var bow := skeleton.get_bone_global_pose(skeleton.find_bone("grip_l"))
	var nock := bow * _string.nock(_draw() * DRAW_LENGTH)
	var fingers := aim * Vector3(0, 0, 0.12)
	var pulling := aim * Basis(Vector3.BACK, Vector3.UP, Vector3.LEFT) * _grip_in_hand(skeleton, "r").inverse()
	reach(skeleton, "r", nock - fingers, Vector3(-1.0, 0.25, -0.3), pulling, _raised)

## Archers stand sideways: the chest turns away while the head keeps looking ahead.
func _twist_chest(skeleton: Skeleton3D) -> void:
	var chest := skeleton.find_bone("spine_03")
	var neck := skeleton.find_bone("neck_01")
	var looking := skeleton.get_bone_global_pose(neck).basis
	_turn(skeleton, chest, Basis(Vector3.UP, -TWIST) * skeleton.get_bone_global_pose(chest).basis, _raised)
	_turn(skeleton, neck, looking, 1.0)

func _grip_in_hand(skeleton: Skeleton3D, side: String) -> Basis:
	return skeleton.get_bone_rest(skeleton.find_bone("grip_" + side)).basis
