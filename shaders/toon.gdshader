shader_type spatial;
render_mode cull_back;
// The cartoon look for everything solid: clean colour, one crisp shadow step, a soft highlight and a rim of light.
// Models carry their paint in the mesh (painted = true). Buildings made in code set base_color, gloss and glow instead.

uniform bool painted = false;
uniform vec4 base_color : source_color = vec4(1.0);
uniform float gloss : hint_range(0.0, 1.0) = 0.0;
uniform float glow : hint_range(0.0, 4.0) = 0.0;
uniform vec4 shade_tint : source_color = vec4(0.52, 0.57, 0.78, 1.0);
uniform float rim_strength : hint_range(0.0, 1.0) = 0.25;
// Tiles: lines drawn on the surface every so many metres. 0 switches them off.
uniform float tile_size = 0.0;
uniform float tile_line = 0.03;
uniform vec4 tile_color : source_color = vec4(0.6, 0.65, 0.75, 1.0);
uniform float tile_variation = 0.05;

varying vec3 world_position;
varying vec3 world_normal;
varying float shine;

void vertex() {
	world_position = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	world_normal = normalize(mat3(MODEL_MATRIX) * NORMAL);
}

float hash(vec2 cell) {
	return fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
}

vec3 tiles(vec3 color) {
	vec3 facing = abs(world_normal);
	vec2 spot = facing.y > 0.6 ? world_position.xz : (facing.x > facing.z ? world_position.zy : world_position.xy);
	vec2 grid = spot / tile_size;
	vec2 cell = floor(grid);
	vec2 edge = min(fract(grid), 1.0 - fract(grid)) * tile_size;
	vec2 blur = fwidth(spot) + 0.0001;
	// Lines thinner than a pixel fade out instead of shimmering.
	vec2 line = (1.0 - smoothstep(vec2(tile_line) * 0.5 - blur, vec2(tile_line) * 0.5 + blur, edge)) * clamp(tile_line / blur, 0.0, 1.0);
	color *= 1.0 + (hash(cell) - 0.5) * 2.0 * tile_variation;
	return mix(color, tile_color.rgb, max(line.x, line.y));
}

void fragment() {
	vec3 color = base_color.rgb;
	float light = glow;
	shine = gloss;
	if (painted) {
		color *= COLOR.rgb;
		shine = UV.x;
		light = max(UV.y, 0.0);
	}
	if (tile_size > 0.0) {
		color = tiles(color);
	}
	ALBEDO = color * (1.0 - light * 0.7);
	ROUGHNESS = 1.0 - shine * 0.6;
	SPECULAR = 0.2;
	float rim = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0);
	EMISSION = color * light * 1.15 + mix(color, vec3(1.0), 0.5) * smoothstep(0.35, 0.6, rim) * rim_strength * clamp(world_normal.y + 0.6, 0.0, 1.0);
}

#include "res://shaders/toon_light.gdshaderinc"
