class_name Dye
extends RefCounted
## Makes recoloured copies of models. Colours live in the corners of a mesh, so a copy can share the game's one material.

const BROW_SHADE := 0.72
static var _finished := {}

## swaps maps paint names to new colours. Skin and hair are recognised by what they are made of.
static func apply(model: Node, look: Look, swaps: Dictionary) -> void:
	for part: MeshInstance3D in model.find_children("*", "MeshInstance3D", true, false):
		part.mesh = _dyed(part.mesh, look, swaps)

static func _dyed(mesh: Mesh, look: Look, swaps: Dictionary) -> Mesh:
	var key := "%s/%s/%s/%s" % [mesh.resource_path, look.skin, look.hair_color, swaps]
	if not _finished.has(key):
		_finished[key] = _recoloured(mesh, _by_surface(look), _by_paint(swaps))
	return _finished[key]

static func _by_surface(look: Look) -> Dictionary:
	var hair := Color(look.hair_color)
	return {Surfaces.surface_index("skin"): Color(look.skin), Surfaces.surface_index("hair"): hair, Surfaces.surface_index("brow"): Color(hair * BROW_SHADE, 1.0)}

static func _by_paint(swaps: Dictionary) -> Dictionary:
	var numbers := {}
	for paint: String in swaps:
		numbers[_number(Surfaces.color(paint), Surfaces.surface(paint))] = swaps[paint]
	return numbers

## A colour the way a mesh stores it: red, green, blue and surface, one byte each.
static func _number(color: Color, surface: int) -> int:
	return color.r8 | color.g8 << 8 | color.b8 << 16 | surface << 24

## Frees colours that nobody wears any more. Bodies that are still in use keep theirs.
static func forget() -> void:
	_finished.clear()

## Works on the stored bytes, because building the mesh anew would lose its simpler versions for far away.
static func _recoloured(mesh: Mesh, by_surface: Dictionary, by_paint: Dictionary) -> Mesh:
	var data := RenderingServer.mesh_get_surface(mesh.get_rid(), 0)
	if not data.has("attribute_data"):   # there is nothing to colour when running without a display
		return mesh
	var bytes: PackedByteArray = data.attribute_data
	var count: int = data.vertex_count
	var offset := RenderingServer.mesh_surface_get_format_offset(data.format, count, Mesh.ARRAY_COLOR)
	var stride := RenderingServer.mesh_surface_get_format_attribute_stride(data.format, count)
	var swapped := {}
	for i in count:
		var at := offset + i * stride
		var before := bytes.decode_u32(at)
		if not swapped.has(before):
			var surface := before >> 24
			var color: Variant = by_paint.get(before, by_surface.get(surface))
			swapped[before] = before if color == null else _number(color, surface)
		bytes.encode_u32(at, swapped[before])
	data.attribute_data = bytes
	data.erase("material")
	var copy := ArrayMesh.new()
	RenderingServer.mesh_add_surface(copy.get_rid(), data)
	copy.custom_aabb = mesh.get_aabb()
	return copy
