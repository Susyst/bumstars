shader_type spatial;
// Cartoon water: a flat colour with moving bright ripples drawn as thin lines.
render_mode unshaded, shadows_disabled;

uniform vec4 color : source_color = vec4(0.2, 0.55, 0.95, 1.0);
varying vec3 place;

void vertex() {
	place = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

vec2 corner(vec2 cell) {
	return fract(sin(vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)))) * 43758.5);
}

// How close a spot is to the border between its two nearest cells.
float ripple(vec2 at) {
	vec2 cell = floor(at);
	float nearest = 8.0;
	float second = 8.0;
	for (int x = -1; x <= 1; x++) {
		for (int y = -1; y <= 1; y++) {
			vec2 other = vec2(float(x), float(y));
			vec2 point = other + 0.5 + 0.38 * sin(TIME * 0.7 + 6.283 * corner(cell + other)) - fract(at);
			float away = dot(point, point);
			second = away < nearest ? nearest : min(second, away);
			nearest = min(nearest, away);
		}
	}
	return sqrt(second) - sqrt(nearest);
}

void fragment() {
	float line = 1.0 - smoothstep(0.04, 0.1, ripple(place.xz * 0.22));
	float far = smoothstep(40.0, 160.0, length(place.xz - CAMERA_POSITION_WORLD.xz));
	float swell = 0.5 + 0.5 * sin(place.x * 0.09 + TIME * 0.5) * sin(place.z * 0.07 - TIME * 0.4);
	ALBEDO = mix(color.rgb * mix(0.82, 1.05, swell), vec3(0.85, 0.96, 1.0), line * 0.55 * (1.0 - far));
}
