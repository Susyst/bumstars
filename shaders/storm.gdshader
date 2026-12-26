shader_type spatial;
// The closing energy wall: glowing hexagons that brighten where waves pass. Unit cylinder, scaled by Storm.
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 color : source_color = vec4(0.85, 0.25, 0.75, 1.0);
uniform float cells = 90.0;

float hexagon(vec2 spot) {
	const vec2 STEP = vec2(1.0, 1.7320508);
	vec2 a = mod(spot, STEP) - STEP * 0.5;
	vec2 b = mod(spot + STEP * 0.5, STEP) - STEP * 0.5;
	vec2 near = dot(a, a) < dot(b, b) ? a : b;
	near = abs(near);
	return max(dot(near, vec2(0.5, 0.8660254)), near.x);
}

void fragment() {
	float up = 1.0 - UV.y;
	vec2 spot = vec2(UV.x * cells, up * 24.0);
	float line = smoothstep(0.42, 0.48, hexagon(spot));
	float wave = 0.5 + 0.5 * sin(up * 22.0 - TIME * 2.5 + sin(UV.x * 50.0) * 0.8);
	ALBEDO = mix(color.rgb, vec3(1.0, 0.85, 1.0), line * 0.4);
	ALPHA = (0.2 + line * 0.45 + wave * 0.12) * (1.0 - smoothstep(0.25, 1.0, up));
}
