class_name Atmosphere
extends Node3D
## A bright day: sun, cartoon sky and a little haze over the distant city.

func _ready() -> void:
	var world := WorldEnvironment.new()
	world.environment = _environment()
	add_child(world)
	add_child(_sunlight())

func _environment() -> Environment:
	var clouds := NoiseTexture2D.new()
	clouds.seamless = true
	clouds.generate_mipmaps = true
	clouds.noise = FastNoiseLite.new()
	(clouds.noise as FastNoiseLite).fractal_octaves = 4
	var sky_material := ShaderMaterial.new()
	sky_material.shader = preload("res://shaders/sky.gdshader")
	sky_material.set_shader_parameter("clouds", clouds)
	var environment := Environment.new()
	environment.background_mode = Environment.BG_SKY
	environment.sky = Sky.new()
	environment.sky.sky_material = sky_material
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color("c4d4ff")
	environment.ambient_light_energy = 0.12
	environment.fog_enabled = true
	environment.fog_light_color = Color("bfe2fb")
	environment.fog_mode = Environment.FOG_MODE_DEPTH
	environment.fog_depth_begin = 60.0
	environment.fog_depth_end = 420.0
	environment.fog_density = 0.75
	environment.fog_sky_affect = 0.0
	return environment

func _sunlight() -> DirectionalLight3D:
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, 32, 0)
	sun.light_color = Color("fff4e0")
	sun.light_energy = 0.52
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.directional_shadow_max_distance = 75.0
	sun.shadow_blur = 0.6
	return sun
