shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;
// The shimmering light inside a gate.

uniform vec4 color : source_color = vec4(0.35, 0.83, 1.0, 1.0);
uniform sampler2D noise : repeat_enable, filter_linear_mipmap;

void fragment() {
	vec2 middle = UV - 0.5;
	float swirl = textureLod(noise, vec2(length(middle) * 0.7 - TIME * 0.12, atan(middle.y, middle.x) / 6.283 + length(middle) * 0.4), 0.0).r;
	float bands = floor(swirl * 5.0) / 5.0;
	float edge = smoothstep(0.32, 0.5, max(abs(middle.x), abs(middle.y)));
	ALBEDO = mix(color.rgb * 0.55, mix(color.rgb, vec3(1.0), 0.55), clamp(bands * 1.1 - 0.15 + edge * 0.6, 0.0, 1.0));
}
