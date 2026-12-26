class_name Boulder
extends StaticBody3D
## A chunk of fallen building. create() picks the diggable Voxel Tools version where that add-on exists
## (desktop) and the plain one where it doesn't (browsers).

const RADIUS := 4.4
var noise_seed := 0

static func create() -> Boulder:
	# load() by path on purpose: naming the classes here would break browsers, which lack the add-on.
	var diggable := ClassDB.class_exists("VoxelBuffer")
	return load("res://src/world/%s_boulder.gd" % ("voxel" if diggable else "solid")).new()

func _init() -> void:
	collision_layer = Layers.WORLD | Layers.BREAKABLE

func take_hit(hit: Hit) -> void:
	var arena := Arena.containing(self)
	arena.effects.sound("dig", hit.point)
	arena.effects.shatter(hit.point, "concrete_dark", 3, 4.0)
