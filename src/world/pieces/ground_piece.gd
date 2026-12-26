class_name GroundPiece
extends MapPiece
## The land: Terrain3D grass that is flat in the middle, so fights are fair, and rolls gently further out.

const TERRAIN_SIZE := 256
const NAVIGATION_HEIGHT := 40.0
var _flat_radius := 20.0
var _hill_height := 3.0

func build() -> void:
	_flat_radius = number("flat_radius", 30.0)
	_hill_height = number("hill_height", 3.0)
	var terrain := Terrain3D.new()
	terrain.free_editor_textures = false
	map.add_child(terrain)
	terrain.material.world_background = Terrain3DMaterial.NONE
	terrain.assets.set_texture_asset(0, _flat_texture(Surfaces.color(text("paint", "green"))))
	terrain.region_size = Terrain3D.SIZE_256
	var half := TERRAIN_SIZE / 2
	var heights := Image.create_empty(TERRAIN_SIZE, TERRAIN_SIZE, false, Image.FORMAT_RF)
	for x in range(-half, half):
		for z in range(-half, half):
			heights.set_pixel(x + half, z + half, Color(_height(x, z), 0, 0))
	var images: Array[Image] = [heights, null, null]
	terrain.data.import_images(images, Vector3(-half, 0, -half), 0.0, 1.0)
	terrain.collision.mode = Terrain3DCollision.FULL_GAME
	var reach := number("radius", 40.0)
	var bounds := AABB(Vector3(-reach, -10, -reach), Vector3(reach * 2, NAVIGATION_HEIGHT, reach * 2))
	map.add_ground_faces(terrain.generate_nav_mesh_source_geometry(bounds, false))

func _height(x: float, z: float) -> float:
	var distance := Vector2(x, z).length()
	return smoothstep(_flat_radius, _flat_radius + 25.0, distance) * _hill_height * (0.5 + map.noise.get_noise_2d(x, z))

## Terrain3D needs textures, so this makes one that is a single colour.
func _flat_texture(color: Color) -> Terrain3DTextureAsset:
	var asset := Terrain3DTextureAsset.new()
	asset.name = "grass"
	asset.albedo_texture = _filled(Color(color, 0.5))
	asset.normal_texture = _filled(Color(0.5, 0.5, 1.0, 1.0))
	return asset

func _filled(color: Color) -> ImageTexture:
	var image := Image.create_empty(64, 64, false, Image.FORMAT_RGBA8)
	image.fill(color)
	image.generate_mipmaps()
	return ImageTexture.create_from_image(image)
