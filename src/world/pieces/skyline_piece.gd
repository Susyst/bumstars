class_name SkylinePiece
extends MapPiece
## Rings of distant towers. "near" and "far" are distances, "count" how many, "low" and "high" their heights, "base" where they stand.

const PAINTS := ["concrete", "concrete_warm", "white", "light_grey", "sky", "concrete_dark"]
const STYLES := ["windows", "windows", "bands", "bands", "glass"]

func build() -> void:
	var random := RandomNumberGenerator.new()
	random.seed = map.noise.seed
	var skyline := Skyline.new()
	var count := int(number("count", 60))
	for i in count:
		# The golden angle spreads them evenly without visible rows.
		var angle := i * 2.39996
		var distance := lerpf(number("near", 90.0), number("far", 220.0), sqrt(float(i) / count))
		var ground := position() + Vector3(cos(angle) * distance, number("base", 0.0), sin(angle) * distance)
		var width := random.randf_range(12.0, 26.0)
		var size := Vector3(width, random.randf_range(number("low", 30.0), number("high", 90.0)), width * random.randf_range(0.7, 1.2))
		var paint: String = PAINTS[random.randi() % PAINTS.size()]
		var style: String = STYLES[random.randi() % STYLES.size()]
		var yaw := roundf(random.randf() * 4.0) * PI / 8.0
		skyline.add_tower(ground, size, paint, style, yaw)
		if random.randf() < 0.45:   # a smaller block on top
			skyline.add_tower(ground + Vector3.UP * size.y, size * Vector3(0.6, 0.25, 0.6), paint, style, yaw)
	var node := skyline.finish()
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	map.add_child(node)
