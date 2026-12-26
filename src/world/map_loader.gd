class_name MapLoader
extends RefCounted
## Reads a JSON map file and builds it piece by piece. To add a new kind of piece, add its class here.

const PIECES := {
	"ground": preload("res://src/world/pieces/ground_piece.gd"),
	"floor": preload("res://src/world/pieces/floor_piece.gd"),
	"stripe": preload("res://src/world/pieces/stripe_piece.gd"),
	"edge": preload("res://src/world/pieces/edge_piece.gd"),
	"building": preload("res://src/world/pieces/building_piece.gd"),
	"skyline": preload("res://src/world/pieces/skyline_piece.gd"),
	"stadium": preload("res://src/world/pieces/stadium_piece.gd"),
	"traffic": preload("res://src/world/pieces/traffic_piece.gd"),
	"screen": preload("res://src/world/pieces/screen_piece.gd"),
	"prop": preload("res://src/world/pieces/prop_piece.gd"),
	"crate": preload("res://src/world/pieces/crate_piece.gd"),
	"loose_crates": preload("res://src/world/pieces/loose_crates_piece.gd"),
	"boulder": preload("res://src/world/pieces/boulder_piece.gd"),
	"portal": preload("res://src/world/pieces/portal_piece.gd"),
	"point": preload("res://src/world/pieces/point_piece.gd"),
	"sign": preload("res://src/world/pieces/sign_piece.gd"),
	"stairs": preload("res://src/world/pieces/stairs_piece.gd"),
	"deck": preload("res://src/world/pieces/deck_piece.gd"),
	"rail": preload("res://src/world/pieces/rail_piece.gd"),
	"water": preload("res://src/world/pieces/water_piece.gd"),
	"station": preload("res://src/world/pieces/station_piece.gd"),
	"group": preload("res://src/world/pieces/group_piece.gd"),
	"ring": preload("res://src/world/pieces/ring_piece.gd"),
}

static func load_map(path: String) -> GameMap:
	var text := FileAccess.get_file_as_string(path)
	var spec: Variant = JSON.parse_string(text)
	assert(spec is Dictionary and spec.has("pieces"), "Bad map file: " + path)
	var map := GameMap.new()
	map.title = spec.get("title", "")
	map.fall_height = spec.get("fall_height", -25.0)
	map.radius = spec.get("radius", 40.0)
	map.noise.seed = int(spec.get("seed", 1))
	map.pieces = spec.pieces
	return map

static func build_piece(map: GameMap, spec: Dictionary) -> void:
	if not PIECES.has(spec.get("type", "")):
		push_error("Unknown map piece: %s" % spec.get("type", "(none)"))
		return
	var piece: MapPiece = PIECES[spec.type].new()
	piece.map = map
	piece.spec = spec
	piece.build()
