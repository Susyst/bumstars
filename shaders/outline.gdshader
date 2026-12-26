shader_type spatial;
render_mode unshaded, cull_front, shadows_disabled;
// Draws a slightly larger dark copy behind a model, which shows as a clean line around it.

uniform vec4 line_color : source_color = vec4(0.09, 0.08, 0.17, 1.0);
uniform float width = 0.0016;
uniform float most_metres = 0.03;

void vertex() {
	// Constant width on screen, but never thicker than most_metres. The paint's alpha switches it off for eyes and lamps.
	float distance_to_camera = length((MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).xyz);
	float scale = length(MODEL_MATRIX[1].xyz);
	VERTEX += NORMAL * min(width * distance_to_camera, most_metres) * COLOR.a / max(scale, 0.001);
}

void fragment() {
	ALBEDO = line_color.rgb;
}
