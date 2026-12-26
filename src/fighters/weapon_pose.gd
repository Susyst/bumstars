class_name WeaponPose
extends SkeletonModifier3D
## Base class for placing the arms by code, on top of whatever the body is doing.

var data: WeaponData
## How far up or down the weapon points, in radians.
var pitch := 0.0

## Called when an attack begins. duration is the time until the next one can start.
func attack(_duration: float) -> void:
	pass

## Bends an arm so that its hand reaches a place. The elbow points towards pole. All in the skeleton's own space.
static func reach(skeleton: Skeleton3D, side: String, target: Vector3, pole: Vector3, hand_basis: Basis, weight: float) -> void:
	var upper := skeleton.find_bone("upperarm_" + side)
	var lower := skeleton.find_bone("lowerarm_" + side)
	var hand := skeleton.find_bone("hand_" + side)
	var shoulder := skeleton.get_bone_global_pose(upper).origin
	var elbow := skeleton.get_bone_global_pose(lower).origin
	var wrist := skeleton.get_bone_global_pose(hand).origin
	var upper_length := shoulder.distance_to(elbow)
	var lower_length := elbow.distance_to(wrist)
	var line := target - shoulder
	var distance := clampf(line.length(), 0.05, (upper_length + lower_length) * 0.995)
	var along := line.normalized()
	var bend := (pole - along * pole.dot(along)).normalized()
	var forward := (upper_length ** 2 - lower_length ** 2 + distance ** 2) / (2.0 * distance)
	var out := sqrt(maxf(upper_length ** 2 - forward ** 2, 0.0))
	_swing(skeleton, upper, elbow - shoulder, along * forward + bend * out, weight)
	elbow = skeleton.get_bone_global_pose(lower).origin
	wrist = skeleton.get_bone_global_pose(hand).origin
	_swing(skeleton, lower, wrist - elbow, shoulder + along * distance - elbow, weight)
	_turn(skeleton, hand, hand_basis, weight)

## Turns a bone so that what pointed one way now points the other way.
static func _swing(skeleton: Skeleton3D, bone: int, from: Vector3, to: Vector3, weight: float) -> void:
	var turn := Quaternion(from.normalized(), to.normalized())
	_turn(skeleton, bone, Basis(turn) * skeleton.get_bone_global_pose(bone).basis, weight)

static func _turn(skeleton: Skeleton3D, bone: int, wanted: Basis, weight: float) -> void:
	var pose := skeleton.get_bone_global_pose(bone)
	pose.basis = Basis(pose.basis.get_rotation_quaternion().slerp(wanted.get_rotation_quaternion(), weight))
	skeleton.set_bone_global_pose(bone, pose)
