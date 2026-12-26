class_name Surfaces
extends RefCounted
## Makes the materials for the game's cartoon look. Colours come by name from data/paints.json.

const PAINT_FILE := "res://data/paints.json"
const TOON := preload("res://shaders/toon.gdshader")
const OUTLINE := preload("res://shaders/outline.gdshader")
const FACADE := preload("res://shaders/facade.gdshader")
static var _paints := {}
static var _made := {}

## The material for models: they carry their own paint, and get a dark outline.
static func painted() -> ShaderMaterial:
	return _once("painted", func() -> ShaderMaterial:
		var material := _toon({"painted": true})
		material.next_pass = ShaderMaterial.new()
		(material.next_pass as ShaderMaterial).shader = OUTLINE
		return material)

## Like painted(), without the outline. For large scenery.
static func painted_scenery() -> ShaderMaterial:
	return _once("scenery", func() -> ShaderMaterial: return _toon({"painted": true}))

## One flat paint, for shapes made in code.
static func paint(paint_name: String) -> ShaderMaterial:
	return _once(paint_name, func() -> ShaderMaterial:
		return _toon({"base_color": color(paint_name), "gloss": _paint(paint_name).get("gloss", 0.0), "glow": _paint(paint_name).get("glow", 0.0)}))

## Paint with square tiles drawn on it.
static func tiled(paint_name: String, tile_size: float, line_paint: String) -> ShaderMaterial:
	return _once("%s/%s/%s" % [paint_name, tile_size, line_paint], func() -> ShaderMaterial:
		return _toon({"base_color": color(paint_name), "tile_size": tile_size, "tile_color": color(line_paint), "tile_line": 0.05}))

## Walls with windows. See facade.gdshader for what the mesh must contain.
static func facade() -> ShaderMaterial:
	return _once("facade", func() -> ShaderMaterial:
		var material := ShaderMaterial.new()
		material.shader = FACADE
		return material)

## Pure light, such as a marker on the ground.
static func shining(light: Color, energy := 1.0) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = light * energy
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	return material

## Gives every mesh in a model the painted material.
static func dress(model: Node) -> void:
	cover(model, painted())

static func cover(model: Node, material: Material) -> void:
	for mesh: MeshInstance3D in model.find_children("*", "MeshInstance3D", true, false):
		mesh.material_override = material

static func color(paint_name: String) -> Color:
	return Color(String(_paint(paint_name).color))

## What a model's corners hold next to their colour: how glossy and how glowing the paint is.
static func shine(paint_name: String) -> Vector2:
	return Vector2(_paint(paint_name).get("gloss", 0.0), _paint(paint_name).get("glow", 0.0))

static func is_known(paint_name: String) -> bool:
	return _all_paints().has(paint_name)

static func _paint(paint_name: String) -> Dictionary:
	assert(is_known(paint_name), "No such paint: " + paint_name)
	return _all_paints().get(paint_name, {"color": "#ff00ff"})

static func _all_paints() -> Dictionary:
	if _paints.is_empty():
		_paints = JSON.parse_string(FileAccess.get_file_as_string(PAINT_FILE)).paints
	return _paints

static func _toon(settings: Dictionary) -> ShaderMaterial:
	var material := ShaderMaterial.new()
	material.shader = TOON
	for setting: String in settings:
		material.set_shader_parameter(setting, settings[setting])
	return material

static func _once(key: String, make: Callable) -> ShaderMaterial:
	if not _made.has(key):
		_made[key] = make.call()
	return _made[key]
