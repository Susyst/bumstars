class_name Surfaces
extends RefCounted
## Makes the materials for the game's cartoon look. Colours come by name from data/paints.json.

const PAINT_FILE := "res://data/paints.json"
const TOON := preload("res://shaders/toon.gdshader")
const OUTLINE := preload("res://shaders/outline.gdshader")
const FACADE := preload("res://shaders/facade.gdshader")
const GRAIN := preload("res://assets/surfaces/grain.png")
## Which channel of the grain texture holds each kind of grain.
const GRAIN_CHANNELS := {"weave": Vector4(1, 0, 0, 0), "scratches": Vector4(0, 1, 0, 0), "pores": Vector4(0, 0, 1, 0), "clouds": Vector4(0, 0, 0, 1)}
static var _file := {}
static var _made := {}

## The material for models: they carry their own paint, and get a dark outline.
static func painted() -> ShaderMaterial:
	return _once("painted", func() -> ShaderMaterial:
		var material := _toon({"painted": true, "rim_light": true})
		material.next_pass = ShaderMaterial.new()
		(material.next_pass as ShaderMaterial).shader = OUTLINE
		(material.next_pass as ShaderMaterial).set_shader_parameter("outlined", _each_surface(func(look: Dictionary) -> float: return look.outline))
		return material)

## Like painted(), without the outline. For large scenery.
static func painted_scenery() -> ShaderMaterial:
	return _once("scenery", func() -> ShaderMaterial: return _toon({"painted": true}))

## One flat paint, for shapes made in code.
static func paint(paint_name: String) -> ShaderMaterial:
	return _once(paint_name, func() -> ShaderMaterial:
		return _toon({"base_color": color(paint_name), "base_surface": surface(paint_name)}))

## Paint with square tiles drawn on it.
static func tiled(paint_name: String, tile_size: float, line_paint: String) -> ShaderMaterial:
	return _once("%s/%s/%s" % [paint_name, tile_size, line_paint], func() -> ShaderMaterial:
		return _toon({"base_color": color(paint_name), "base_surface": surface(paint_name), "tile_size": tile_size, "tile_color": color(line_paint), "tile_line": 0.05}))

## Walls with windows. See facade.gdshader for what the mesh must contain.
static func facade() -> ShaderMaterial:
	return _once("facade", func() -> ShaderMaterial:
		var material := ShaderMaterial.new()
		material.shader = FACADE
		return material)

## Pure light, such as a marker on the ground.
static func shining(light: Color) -> StandardMaterial3D:
	return _once("light/" + light.to_html(), func() -> StandardMaterial3D:
		var material := StandardMaterial3D.new()
		material.albedo_color = light
		material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		return material)

## Gives every mesh in a model the painted material.
static func dress(model: Node) -> void:
	cover(model, painted())

static func cover(model: Node, material: Material) -> void:
	for mesh: MeshInstance3D in model.find_children("*", "MeshInstance3D", true, false):
		mesh.material_override = material

static func color(paint_name: String) -> Color:
	return Color(String(_paint(paint_name).color))

## The number of what a paint is made of, such as cloth or metal. Models store it next to their colour.
static func surface(paint_name: String) -> int:
	return surface_index(_paint(paint_name).surface)

static func surface_index(surface_name: String) -> int:
	return _read().surfaces.keys().find(surface_name)

static func is_known(paint_name: String) -> bool:
	return _read().paints.has(paint_name)

static func _paint(paint_name: String) -> Dictionary:
	assert(is_known(paint_name), "No such paint: " + paint_name)
	return _read().paints.get(paint_name, {"color": "#ff00ff", "surface": "painted"})

static func _read() -> Dictionary:
	if _file.is_empty():
		_file = JSON.parse_string(FileAccess.get_file_as_string(PAINT_FILE))
	return _file

## One value for every surface in the file, in the order the shaders expect.
static func _each_surface(value: Callable) -> Array:
	return _read().surfaces.values().map(value)

static func _toon(settings: Dictionary) -> ShaderMaterial:
	var material := ShaderMaterial.new()
	material.shader = TOON
	material.set_shader_parameter("grain", GRAIN)
	material.set_shader_parameter("looks", _each_surface(func(look: Dictionary) -> Vector4: return Vector4(look.gloss, look.metal, look.get("glow", 0.0), look.wear)))
	material.set_shader_parameter("grains", _each_surface(func(look: Dictionary) -> Vector4: return GRAIN_CHANNELS[look.grain]))
	material.set_shader_parameter("grain_fit", _each_surface(func(look: Dictionary) -> Vector4: return Vector4(look.scale, look.bump, look.dirt, look.get("hollow", 1.0))))
	for setting: String in settings:
		material.set_shader_parameter(setting, settings[setting])
	return material

## Materials are kept for good: one that nothing uses has to be prepared by the graphics driver again.
static func _once(key: String, make: Callable) -> Material:
	if not _made.has(key):
		_made[key] = make.call()
	return _made[key]
