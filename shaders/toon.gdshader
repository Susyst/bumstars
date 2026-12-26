shader_type spatial;
render_mode cull_back, ambient_light_disabled;
// The look of everything solid. Models carry their paint, surface number, resting place and exposure in the mesh (painted = true).
// Floors and other shapes made in code set base_color and base_surface instead. The surface lists come from data/paints.json.

const int SURFACES = 24;
uniform bool painted = false;
uniform bool rim_light = false;
uniform vec4 base_color : source_color = vec4(1.0);
uniform int base_surface = 0;
uniform vec4 looks[SURFACES];    // gloss, metal, glow, wear
uniform vec4 grains[SURFACES];   // which channel of the grain texture
uniform vec4 grain_fit[SURFACES];  // tiles per metre, bump, how patchy with dirt, how dark in hollows
uniform sampler2D grain : repeat_enable, filter_linear_mipmap_anisotropic;
uniform vec4 shade_tint : source_color = vec4(0.50, 0.46, 0.74, 1.0);
uniform vec4 sky_light : source_color = vec4(0.62, 0.76, 1.0, 1.0);
uniform vec4 ground_light : source_color = vec4(0.50, 0.47, 0.50, 1.0);
uniform float ambient = 0.4;
// Tiles: lines drawn on the surface every so many metres. 0 switches them off.
uniform float tile_size = 0.0;
uniform float tile_line = 0.05;
uniform vec4 tile_color : source_color = vec4(0.6, 0.65, 0.75, 1.0);
uniform float tile_variation = 0.05;

varying vec3 rest;
varying vec3 rest_normal;
varying vec3 world_position;
varying float cavity;
varying flat int surface;
varying float shine;
varying float metalness;
varying float brush;

void vertex() {
	world_position = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	rest_normal = painted ? NORMAL : normalize(mat3(MODEL_MATRIX) * NORMAL);
	rest = painted ? vec3(UV, UV2.x) : world_position;
	cavity = painted ? UV2.y : 0.5;
	surface = painted ? int(COLOR.a * 255.0 + 0.5) : base_surface;
}

float hash(vec2 cell) {
	return fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
}

// The grain seen from three sides, blended by which way the surface faces.
vec4 grain_at(vec3 spot, vec3 facing) {
	vec3 share = pow(abs(facing), vec3(4.0));
	share /= share.x + share.y + share.z;
	return texture(grain, spot.zy) * share.x + texture(grain, spot.xz) * share.y + texture(grain, spot.xy) * share.z;
}

vec3 tiles(vec3 color) {
	vec3 facing = abs(rest_normal);
	vec2 spot = facing.y > 0.6 ? world_position.xz : (facing.x > facing.z ? world_position.zy : world_position.xy);
	vec2 grid = spot / tile_size;
	vec2 edge = min(fract(grid), 1.0 - fract(grid)) * tile_size;
	vec2 blur = fwidth(spot) + 0.0001;
	// Lines thinner than a pixel fade out instead of shimmering.
	vec2 line = (1.0 - smoothstep(vec2(tile_line) * 0.5 - blur, vec2(tile_line) * 0.5 + blur, edge)) * clamp(tile_line / blur, 0.0, 1.0);
	color *= 1.0 + (hash(floor(grid)) - 0.5) * 2.0 * tile_variation;
	return mix(color, tile_color.rgb, max(line.x, line.y));
}

// Tilts the normal as if the height were real.
vec3 bumped(vec3 normal, vec3 position, float height) {
	vec3 across = dFdx(position), down = dFdy(position);
	vec3 r1 = cross(down, normal), r2 = cross(normal, across);
	float size = dot(across, r1);
	vec3 slope = sign(size) * (dFdx(height) * r1 + dFdy(height) * r2);
	return normalize(abs(size) * normal - slope);
}

void fragment() {
	vec3 color = painted ? COLOR.rgb : base_color.rgb;
	vec4 look = looks[surface];
	vec4 fit = grain_fit[surface];
	if (tile_size > 0.0) {
		color = tiles(color);
	}
	float close = 1.0 - smoothstep(6.0, 24.0, -VERTEX.z);
	vec3 facing = normalize(rest_normal);
	vec4 fine = grain_at(rest * fit.x, facing);
	vec4 broad = grain_at(rest * 0.8 + 0.37, facing);
	float height = dot(fine, grains[surface]);
	float dirt = broad.a;
	shine = look.x;
	metalness = look.y;
	brush = painted ? (dirt - 0.5) * 0.22 : 0.0;

	// Hollows are dark and dirty, exposed edges are worn down to bright metal.
	float hollow = smoothstep(0.5, 0.05, cavity) * fit.w;
	color *= 1.0 + (height - 0.5) * 0.55 * min(fit.y + 0.08, 1.0) * (0.35 + close * 0.65);
	color *= 1.0 + (dirt - 0.5) * 0.6 * fit.z;
	color *= mix(vec3(1.0), vec3(0.62, 0.50, 0.66), hollow * (1.0 - look.z));
	float worn = smoothstep(0.62, 0.80, cavity + (dirt - 0.5) * 0.3 + (height - 0.5) * 0.25) * look.w;
	color = mix(color, vec3(0.50, 0.52, 0.56), worn * 0.8);
	shine = mix(shine, 0.7, worn * 0.7) * (1.0 - hollow * 0.6) * (0.75 + height * 0.5);
	metalness = mix(metalness, 0.85, worn);

	NORMAL = bumped(NORMAL, VERTEX, height * fit.y * 0.004 * close / max(fit.x * 0.35, 0.4));
	vec3 world_normal = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz);
	vec3 bounce = normalize((INV_VIEW_MATRIX * vec4(reflect(-VIEW, NORMAL), 0.0)).xyz);
	float open = mix(1.0, 0.35, hollow);
	vec3 around = mix(ground_light.rgb, sky_light.rgb, world_normal.y * 0.5 + 0.5) * ambient * open;
	// A made-up reflection: bright sky above, a dark band at the horizon, pale ground below.
	vec3 mirror = mix(vec3(0.13, 0.15, 0.21), sky_light.rgb * 1.15, smoothstep(0.0, 0.55, bounce.y));
	mirror = mix(mirror, ground_light.rgb * 0.8, smoothstep(-0.05, -0.6, bounce.y));
	float edge_on = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0);
	// Outlined models catch a little extra light on their outline, so that fighters stand out against dark streets.
	float rim = rim_light ? smoothstep(0.62, 0.70, 1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0)) * smoothstep(-0.1, 0.3, world_normal.y) : 0.0;
	around += sky_light.rgb * 0.06 * open * float(painted);
	vec3 reflection = mirror * mix(vec3(0.05 + edge_on * 0.35), color * 1.3 + edge_on * 0.25, metalness) * shine * open;

	ALBEDO = color * (1.0 - look.z);
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
	EMISSION = color * look.z * 1.15 + (color * around * (1.0 - metalness * 0.45) + reflection + sky_light.rgb * (color * 0.6 + 0.12) * rim * open) * (1.0 - look.z);
}

#include "res://shaders/toon_light.gdshaderinc"
