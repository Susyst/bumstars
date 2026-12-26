shader_type spatial;
// Walls of buildings, with windows drawn by the shader so that a whole skyline is one mesh.
// COLOR is the wall paint, its alpha the window style. UV is metres along and up the wall, UV2.x a number per building.

uniform vec4 shade_tint : source_color = vec4(0.52, 0.50, 0.78, 1.0);
const float brush = 0.0;
uniform vec4 glass_bright : source_color = vec4(0.62, 0.84, 0.97, 1.0);
uniform vec4 glass_deep : source_color = vec4(0.24, 0.47, 0.72, 1.0);
uniform vec4 lamp_light : source_color = vec4(1.0, 0.86, 0.55, 1.0);
const float FLOOR_HEIGHT = 3.4;
const float SHOP_HEIGHT = 4.4;
varying float shine;
varying float metalness;

float hash(vec2 cell) {
	return fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
}

float inside(vec2 spot, vec2 low, vec2 high, vec2 blur) {
	vec2 a = smoothstep(low - blur, low + blur, spot) * (1.0 - smoothstep(high - blur, high + blur, spot));
	return a.x * a.y;
}

void fragment() {
	vec3 wall = COLOR.rgb;
	float style = COLOR.a;
	bool shop = UV.y < SHOP_HEIGHT;
	float width = shop ? 4.2 : (style > 0.75 ? 1.7 : (style > 0.4 ? 5.1 : 2.6));
	vec2 size = vec2(width, shop ? SHOP_HEIGHT : FLOOR_HEIGHT);
	vec2 grid = vec2(UV.x, shop ? UV.y : UV.y - SHOP_HEIGHT) / size;
	vec2 cell = floor(grid);
	vec2 spot = fract(grid);
	vec2 blur = clamp(fwidth(grid), vec2(0.002), vec2(0.5));
	vec4 frame = style > 0.75 ? vec4(0.04, 0.06, 0.96, 0.94) : (style > 0.4 ? vec4(0.02, 0.3, 0.98, 0.8) : vec4(0.2, 0.22, 0.8, 0.82));
	if (shop) {
		frame = vec4(0.07, 0.1, 0.93, 0.78);
	}
	float window = inside(spot, frame.xy, frame.zw, blur);
	float number = hash(cell + UV2.x * 17.0);
	float glint = smoothstep(0.0, 0.04, sin((spot.x * width + spot.y * size.y) * 1.6 + number * 6.28) - 0.75) * 0.16;
	vec3 glass = mix(glass_deep.rgb, glass_bright.rgb, clamp(spot.y * 0.6 + number * 0.35, 0.0, 1.0)) + glint;
	float lamp = step(shop ? 0.45 : 0.9, number);
	glass = mix(glass, lamp_light.rgb, lamp * 0.75);
	// A sill under each window and a pale line between floors.
	float sill = inside(spot, vec2(frame.x - 0.03, frame.y - 0.06), vec2(frame.z + 0.03, frame.y), blur);
	vec3 color = mix(wall, wall * 1.18, sill * step(style, 0.4));
	color = mix(color, glass, window);
	// Far away the windows melt into one calm tone instead of flickering.
	float share = (frame.z - frame.x) * (frame.w - frame.y);
	vec3 average = mix(wall, mix(glass_deep.rgb, glass_bright.rgb, 0.45), share * 0.7);
	color = mix(color, average, smoothstep(0.1, 0.35, max(blur.x, blur.y)));
	float faces_side = step(abs(normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz).y), 0.5);
	ALBEDO = mix(wall, color, faces_side);
	EMISSION = glass * window * lamp * 0.12 * faces_side;
	metalness = 0.0;
	shine = window * faces_side * 0.5;
	ROUGHNESS = 0.8;
	SPECULAR = 0.1;
}

#include "res://shaders/toon_light.gdshaderinc"
