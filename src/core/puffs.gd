class_name Puffs
extends RefCounted
## Soft round clouds: dust from footsteps and landings, smoke from hits.

## Kept, because a material that nothing uses any more has to be prepared again, and that takes a visible moment.
static var _material: StandardMaterial3D

static func card(size: float) -> QuadMesh:
	var quad := QuadMesh.new()
	quad.size = Vector2.ONE * size
	quad.material = _soft_material()
	return quad

static func _soft_material() -> StandardMaterial3D:
	if _material:
		return _material
	var blob := GradientTexture2D.new()
	blob.fill = GradientTexture2D.FILL_RADIAL
	blob.fill_from = Vector2(0.5, 0.5)
	blob.fill_to = Vector2(0.98, 0.5)
	blob.gradient = Gradient.new()
	blob.gradient.set_color(0, Color.WHITE)
	blob.gradient.set_color(1, Color(1, 1, 1, 0))
	var material := StandardMaterial3D.new()
	material.albedo_texture = blob
	material.vertex_color_use_as_albedo = true
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	_material = material
	return material

## One burst of dust. Add it to the tree and free it after its lifetime.
static func burst(color: Color, size: float, amount: int) -> CPUParticles3D:
	var puff := CPUParticles3D.new()
	puff.one_shot = true
	puff.explosiveness = 0.95
	puff.amount = amount
	puff.lifetime = 1.1
	puff.direction = Vector3.UP
	puff.spread = 80.0
	puff.gravity = Vector3(0, -0.6, 0)
	puff.damping_min = 2.0
	puff.damping_max = 3.5
	puff.initial_velocity_min = size * 0.8
	puff.initial_velocity_max = size * 2.4
	puff.scale_amount_min = 0.6
	puff.scale_amount_max = 1.5
	puff.mesh = card(size)
	puff.color_ramp = Gradient.new()
	puff.color_ramp.set_color(0, Color(color, 0.55))
	puff.color_ramp.set_color(1, Color(color, 0.0))
	return puff
