class_name FighterVisual
extends Node3D
## The body you see: loads the model, puts weapons in its hands and blends its animations.
## Every fighter shares one animation library, because they all have the same bones.

const LIBRARY := preload("res://assets/fighters/animations.glb")
const LIBRARY_PELVIS_HEIGHT := 0.9167
const UPPER_BODY := ["spine", "neck", "head", "clavicle", "arm", "hand", "index", "middle", "ring", "pinky", "thumb"]
const GAITS := {"walk": 1.6, "jog": 3.8, "sprint": 6.8}
const LOOPING := ["idle_sword", "idle_subtle", "polearm_idle", "polearm_run", "rifle_idle", "rifle_run", "rifle_walk", "pistol_idle", "pistol_walk", "walk", "jog", "sprint", "jump_air"]
const TURN_RATE := 14.0
const HIT_COLOR := Color(1.0, 0.25, 0.12)

var _model: Node3D
var _stance := ""
var _run := ""
var _player := AnimationPlayer.new()
var _tree := AnimationTree.new()
var _blend := AnimationNodeBlendTree.new()
var _air_blend := 0.0
## Every fighter flashes with a copy of this one. It is kept so that the graphics driver prepares it only once.
static var _flash_look: StandardMaterial3D
var _hurt: StandardMaterial3D
var _head := ProudHead.new()
var _pose: WeaponPose

static func create(data: FighterData) -> FighterVisual:
	var visual := FighterVisual.new()
	visual._model = _dressed(data.look) if data.look else data.model.instantiate()
	visual._stance = data.weapon.stance
	visual._run = data.weapon.run
	Surfaces.dress(visual._model)
	visual.scale = Vector3.ONE * data.model_scale
	visual.add_child(visual._model)
	if data.weapon.pose:
		visual._pose = data.weapon.pose.new()
		visual._pose.data = data.weapon
	visual._hold(data.weapon.prop, data.weapon.hand)
	visual._hold(data.weapon.off_hand_prop, "l")
	return visual

## A person: an outfit with a face and hair on its head bone, all in the colours of their look.
static func _dressed(look: Look) -> Node3D:
	var body: Node3D = Roster.part("outfit_" + look.outfit).instantiate()
	Dye.apply(body, look, look.dyes())
	var neck := BoneAttachment3D.new()
	neck.bone_name = ProudHead.HEAD
	body.find_child("Skeleton3D", true, false).add_child(neck)
	for part: String in ["face_" + look.face, "hair_" + look.hair]:
		var piece: Node3D = Roster.part(part).instantiate()
		Dye.apply(piece, look, {})
		neck.add_child(piece)
	body.scale = look.proportions()
	return body

func _ready() -> void:
	if _flash_look == null:
		_flash_look = StandardMaterial3D.new()
		_flash_look.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		_flash_look.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_hurt = _flash_look.duplicate()
	_skeleton().add_child(_head)
	if _pose:
		_skeleton().add_child(_pose)
	_load_animations()
	_build_animation_tree()

func facing() -> Vector3:
	return Vector3(sin(rotation.y), 0, cos(rotation.y))

func face(direction: Vector3) -> void:
	rotation.y = atan2(direction.x, direction.z)

func update_motion(direction: Vector3, speed: float, on_floor: bool, delta: float) -> void:
	if Vector2(direction.x, direction.z).length() > 0.05:
		rotation.y = lerp_angle(rotation.y, atan2(direction.x, direction.z), 1.0 - exp(-TURN_RATE * delta))
	_air_blend = move_toward(_air_blend, 0.0 if on_floor else 1.0, delta * 7.0)
	_tree.set("parameters/move/blend_position", speed / scale.x)
	_tree.set("parameters/air/blend_amount", _air_blend)

## Points the weapon up or down, if it can.
func aim(direction: Vector3) -> void:
	if _pose:
		_pose.pitch = asin(clampf(direction.y, -1.0, 1.0))

func play_attack(animation: String, duration: float) -> void:
	if _pose:
		_pose.attack(duration)
	_fire("attack", animation, duration)

func play_full_body(animation: String, duration: float) -> void:
	_fire("action", animation, duration)

func play_death() -> void:
	_tree.active = false
	if _pose:
		_pose.active = false
	_head.active = false
	_player.play(["death_b", "death_c"].pick_random(), 0.12, 1.5)

## Whirls the whole body around, for spinning attacks.
func spin(turns: int, seconds: float) -> void:
	create_tween().tween_property(_model, "rotation:y", TAU * turns, seconds).from(0.0)

func flash() -> void:
	_set_overlay(_hurt)
	var tween := create_tween()
	tween.tween_method(func(value: float) -> void: _hurt.albedo_color = Color(HIT_COLOR, value), 0.55, 0.0, 0.2)
	tween.tween_callback(_set_overlay.bind(null))

func _set_overlay(material: Material) -> void:
	for mesh: MeshInstance3D in _model.find_children("*", "MeshInstance3D", true, false):
		mesh.material_overlay = material

func _hold(prop: PackedScene, hand: String) -> void:
	if prop == null:
		return
	var grip := BoneAttachment3D.new()
	grip.bone_name = "grip_" + hand
	_skeleton().add_child(grip)
	var item := prop.instantiate()
	Surfaces.dress(item)
	grip.add_child(item)

func _skeleton() -> Skeleton3D:
	return _model.find_child("Skeleton3D", true, false)

func _load_animations() -> void:
	var source := LIBRARY.instantiate()
	var shared: AnimationPlayer = source.find_child("AnimationPlayer", true, false)
	_player.root_node = NodePath("..")
	_model.add_child(_player)
	_player.add_animation_library("", shared.get_animation_library(""))
	for animation: String in LOOPING:
		_player.get_animation(animation).loop_mode = Animation.LOOP_LINEAR
	source.free()
	# The library was made for one body height. This fits hip movement to longer or shorter legs.
	var skeleton := _skeleton()
	skeleton.motion_scale = skeleton.get_bone_global_rest(skeleton.find_bone("pelvis")).origin.y / LIBRARY_PELVIS_HEIGHT

func _build_animation_tree() -> void:
	var move := AnimationNodeBlendSpace1D.new()
	move.max_space = 12.0
	move.add_blend_point(_animation(_stance), 0.0, -1, "stand")
	for gait: String in GAITS:
		# Two-handed weapons have their own run, so that both hands stay on them.
		move.add_blend_point(_animation(_run if _run != "" else gait), GAITS[gait], -1, gait)
	_blend.add_node("move", move)
	_blend.add_node("falling", _animation("jump_air"))
	_blend.add_node("air", AnimationNodeBlend2.new())
	_blend.connect_node("air", 0, "move")
	_blend.connect_node("air", 1, "falling")
	_add_one_shot("attack", "air", true)
	_add_one_shot("action", "attack", false)
	_blend.connect_node("output", 0, "action")
	_tree.tree_root = _blend
	_tree.anim_player = NodePath("../" + str(get_path_to(_player)))
	add_child(_tree)
	_tree.active = true

## Attacks only move the upper body, so the legs keep running. Full-body actions take over completely.
func _add_one_shot(shot_name: String, input: String, upper_body_only: bool) -> void:
	var shot := AnimationNodeOneShot.new()
	shot.fadein_time = 0.06
	shot.fadeout_time = 0.16
	if upper_body_only:
		shot.filter_enabled = true
		for path in _upper_body_tracks():
			shot.set_filter_path(path, true)
	_blend.add_node(shot_name + "_clip", _animation(_stance))
	_blend.add_node(shot_name + "_speed", AnimationNodeTimeScale.new())
	_blend.add_node(shot_name, shot)
	_blend.connect_node(shot_name + "_speed", 0, shot_name + "_clip")
	_blend.connect_node(shot_name, 0, input)
	_blend.connect_node(shot_name, 1, shot_name + "_speed")

func _fire(shot_name: String, animation: String, duration: float) -> void:
	(_blend.get_node(shot_name + "_clip") as AnimationNodeAnimation).animation = animation
	_tree.set("parameters/%s_speed/scale" % shot_name, _player.get_animation(animation).length / duration)
	_tree.set("parameters/%s/request" % shot_name, AnimationNodeOneShot.ONE_SHOT_REQUEST_FIRE)

func _upper_body_tracks() -> Array[NodePath]:
	var tracks: Array[NodePath] = []
	var sample := _player.get_animation(_stance)
	for i in sample.get_track_count():
		var path := sample.track_get_path(i)
		var bone := String(path.get_concatenated_subnames())
		if UPPER_BODY.any(func(part: String) -> bool: return bone.begins_with(part) or bone.contains("arm")):
			tracks.append(path)
	return tracks

func _animation(animation: String) -> AnimationNodeAnimation:
	var node := AnimationNodeAnimation.new()
	node.animation = animation
	return node
