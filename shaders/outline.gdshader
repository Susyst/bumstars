shader_type spatial;
render_mode unshaded, cull_front, shadows_disabled;
// Draws a slightly larger dark copy behind a model, which shows as a clean line around it.

uniform vec4 line_color : source_color = vec4(0.09, 0.08, 0.17, 1.0);
uniform float width = 0.0015;
uniform float most_metres = 0.02;
uniform float outlined[24];

varying vec3 ink;

void vertex() {
	// Constant width on screen, but never thicker than most_metres. Some surfaces, such as eyes and lamps, have none.
	float distance_to_camera = length((MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).xyz);
	float scale = length(MODEL_MATRIX[1].xyz);
	// The ink takes on a little of the paint, which looks livelier than plain black.
	ink = mix(line_color.rgb, COLOR.rgb * COLOR.rgb * 0.3, 0.45);
	VERTEX += NORMAL * min(width * distance_to_camera, most_metres) * outlined[int(COLOR.a * 255.0 + 0.5)] / max(scale, 0.001);
}

void fragment() {
	ALBEDO = ink;
}
