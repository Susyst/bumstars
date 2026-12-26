shader_type spatial;
// A soft column of light that fades upwards, so that things on the ground can be seen from far away.
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 color : source_color = vec4(1.0);

void fragment() {
	ALBEDO = color.rgb;
	float edge = abs(dot(NORMAL, VIEW));
	ALPHA = edge * edge * pow(UV.y, 1.5) * 0.55;
}
