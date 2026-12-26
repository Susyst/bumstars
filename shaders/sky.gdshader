shader_type sky;
// A clear cartoon sky: deep blue overhead, pale at the horizon, with puffy clouds in two flat tones.

uniform sampler2D clouds : repeat_enable, filter_linear_mipmap;
uniform vec4 zenith : source_color = vec4(0.17, 0.47, 0.90, 1.0);
uniform vec4 horizon : source_color = vec4(0.72, 0.90, 0.99, 1.0);
uniform vec4 ground : source_color = vec4(0.62, 0.74, 0.88, 1.0);

void sky() {
	float up = EYEDIR.y;
	vec3 color = mix(horizon.rgb, zenith.rgb, pow(clamp(up, 0.0, 1.0), 0.6));
	color = mix(color, ground.rgb, smoothstep(0.0, -0.15, up));
	float sun = max(dot(EYEDIR, LIGHT0_DIRECTION), 0.0);
	color += vec3(1.0, 0.93, 0.75) * pow(sun, 24.0) * 0.2;
	color = mix(color, vec3(1.0, 0.98, 0.88), smoothstep(0.9975, 0.998, sun));
	if (up > 0.015) {
		vec2 spot = EYEDIR.xz / (up + 0.22) * 0.12 + TIME * 0.0004;
		float shape = texture(clouds, spot).r * 0.75 + texture(clouds, spot * 3.3).r * 0.25;
		float shade = texture(clouds, spot + vec2(0.012, 0.016)).r * 0.75 + texture(clouds, spot * 3.3).r * 0.25;
		float cover = smoothstep(0.565, 0.58, shape) * smoothstep(0.015, 0.1, up);
		color = mix(color, mix(vec3(0.83, 0.9, 0.98), vec3(1.0), smoothstep(0.62, 0.6, shade)), cover * 0.95);
	}
	COLOR = color;
}
