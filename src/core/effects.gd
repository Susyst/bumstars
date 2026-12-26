class_name Effects
extends Node3D
## Everything that is only for show: Effekseer effects, sounds, damage numbers and Jolt debris.

const EFFECT_PATH := "res://assets/fx/m3/ef_%s.efkefc"
const SOUND_PATH := "res://assets/sfx/%s.wav"
const EFFECTS := ["fire01", "fire03", "lightning01", "parts_hit01", "wind01"]
const SOUNDS := ["boom", "cast", "chop", "cube", "dig", "hit", "horn", "lose", "pickup", "shoot", "super", "swing", "win"]
const MAX_DEBRIS := 40
const DUST := Color("dfe6f2")
const FONT := preload("res://assets/font.tres")

var camera: FollowCamera
## Shared by all areas, so that nothing loads twice.
static var _cache := {}
var _debris: Array[RigidBody3D] = []

## Loads everything up front so the first explosion doesn't stutter.
func _ready() -> void:
	for effect: String in EFFECTS:
		_load(EFFECT_PATH % effect)
	for sound_name: String in SOUNDS:
		_load(SOUND_PATH % sound_name)

## Plays one of each, see Rehearsal.
func rehearse(at: Vector3) -> void:
	for effect: String in EFFECTS:
		play(effect, at, 0.5, 0.7)
	shatter(at, "white", 1)
	warning_ring(at, 1.0, 0.7, Color.WHITE)
	floating_text(at, "+0123456789", Color.WHITE)

func play(effect: String, at: Vector3, size := 1.0, seconds := 2.0) -> void:
	var emitter := EffekseerEmitter3D.new()
	add_child(emitter)
	emitter.effect = _load(EFFECT_PATH % effect)
	emitter.global_position = at
	emitter.scale = Vector3.ONE * size
	emitter.play()
	_free_later(emitter, seconds)

func sound(sound_name: String, at: Vector3, volume := 0.0) -> void:
	var speaker := AudioStreamPlayer3D.new()
	speaker.stream = _load(SOUND_PATH % sound_name)
	speaker.volume_db = volume
	speaker.pitch_scale = randf_range(0.93, 1.07)
	speaker.unit_size = 9.0
	speaker.max_distance = 70.0
	add_child(speaker)
	speaker.global_position = at
	speaker.finished.connect(speaker.queue_free)
	speaker.play()

func interface_sound(sound_name: String, volume := -4.0) -> void:
	var speaker := AudioStreamPlayer.new()
	speaker.stream = _load(SOUND_PATH % sound_name)
	speaker.volume_db = volume
	add_child(speaker)
	speaker.finished.connect(speaker.queue_free)
	speaker.play()

func shake_from(at: Vector3, strength: float) -> void:
	if camera:
		camera.shake(strength * clampf(1.0 - camera.global_position.distance_to(at) / 35.0, 0.0, 1.0))

func floating_text(at: Vector3, text: String, color: Color, size := 60) -> void:
	var label := Label3D.new()
	label.text = text
	label.font = FONT
	label.font_size = size
	label.outline_size = 16
	label.modulate = color
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.no_depth_test = true
	label.fixed_size = true
	label.pixel_size = 0.0009
	add_child(label)
	label.global_position = at + Vector3(randf_range(-0.4, 0.4), 0.3, randf_range(-0.4, 0.4))
	var tween := create_tween()
	tween.tween_property(label, "position:y", label.position.y + 1.4, 0.7).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	tween.parallel().tween_property(label, "modulate:a", 0.0, 0.25).set_delay(0.45)
	tween.tween_callback(label.queue_free)

func warning_ring(at: Vector3, radius: float, seconds: float, color: Color) -> void:
	var ring := MeshInstance3D.new()
	var torus := TorusMesh.new()
	torus.inner_radius = 0.94
	torus.outer_radius = 1.0
	torus.rings = 48
	ring.mesh = torus
	ring.material_override = Surfaces.shining(color)
	add_child(ring)
	ring.global_position = at + Vector3.UP * 0.12
	ring.scale = Vector3.ONE * 0.2
	create_tween().tween_property(ring, "scale", Vector3(radius, 1.0, radius), seconds)
	_free_later(ring, seconds + 0.1)

## Throws chips of one paint, such as "blue" or "concrete", with a little dust.
func shatter(at: Vector3, paint_name: String, pieces: int, power := 6.0) -> void:
	dust(at, 0.6)
	var material := Surfaces.paint(paint_name)
	for i in pieces:
		_debris.append(_spawn_shard(at, material, power))
	while _debris.size() > MAX_DEBRIS:
		var oldest: Variant = _debris.pop_front()
		if is_instance_valid(oldest):
			oldest.queue_free()

func dust(at: Vector3, size: float, color := DUST, amount := 10) -> void:
	var puff := Puffs.burst(color, size, amount)
	add_child(puff)
	puff.global_position = at
	puff.emitting = true
	_free_later(puff, 1.5)

func _spawn_shard(at: Vector3, material: Material, power: float) -> RigidBody3D:
	var size := Vector3(randf_range(0.15, 0.5), randf_range(0.12, 0.35), randf_range(0.15, 0.5))
	var mesh := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = size
	mesh.mesh = box
	mesh.material_override = material
	var shape := CollisionShape3D.new()
	var box_shape := BoxShape3D.new()
	box_shape.size = size
	shape.shape = box_shape
	var shard := RigidBody3D.new()
	shard.collision_layer = Layers.LOOSE
	shard.collision_mask = Layers.WORLD
	shard.mass = 0.4
	shard.add_child(mesh)
	shard.add_child(shape)
	add_child(shard)
	shard.global_position = at + Vector3(randf_range(-0.5, 0.5), randf_range(0.2, 1.0), randf_range(-0.5, 0.5))
	shard.linear_velocity = Vector3(randf_range(-1, 1), randf_range(0.5, 1.4), randf_range(-1, 1)) * power
	shard.angular_velocity = Vector3(randf_range(-9, 9), randf_range(-9, 9), randf_range(-9, 9))
	_free_later(shard, randf_range(4.0, 7.0))
	return shard

func _free_later(node: Node, seconds: float) -> void:
	var timer := Timer.new()
	node.add_child(timer)
	timer.timeout.connect(node.queue_free)
	timer.start(seconds)

func _load(path: String) -> Resource:
	if not _cache.has(path):
		_cache[path] = load(path)
	return _cache[path]
