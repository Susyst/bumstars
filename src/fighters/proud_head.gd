class_name ProudHead
extends SkeletonModifier3D
## Keeps a fighter's chin up. Many of the shared animations look at the floor, which hides the face.

const HEAD := "head"
const LIFT := 0.65

func _process_modification() -> void:
	var skeleton := get_skeleton()
	var bone := skeleton.find_bone(HEAD)
	var pose := skeleton.get_bone_global_pose(bone)
	var upright := skeleton.get_bone_global_rest(bone).basis.get_rotation_quaternion()
	pose.basis = Basis(pose.basis.get_rotation_quaternion().slerp(upright, LIFT))
	skeleton.set_bone_global_pose(bone, pose)
