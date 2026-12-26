// Shared by every solid surface: comic-book light with one firm edge between light and shadow, and crisp highlights.
// The including shader sets shade_tint, shine (0 cloth, 1 polished), metalness and brush, which makes the shadow's edge look painted.

void light() {
	float facing = dot(NORMAL, LIGHT) + brush;
	float reach = LIGHT_IS_DIRECTIONAL ? 1.0 : ATTENUATION;
	float open = LIGHT_IS_DIRECTIONAL ? smoothstep(0.35, 0.6, ATTENUATION) : 1.0;
	float lit = (smoothstep(0.02, 0.09, facing) * 0.86 + smoothstep(0.5, 0.62, facing) * 0.14) * open;
	// Shadows keep the paint's own hue and grow richer instead of greyer.
	float brightest = max(max(ALBEDO.r, ALBEDO.g), max(ALBEDO.b, 0.02));
	vec3 rich = pow(max(ALBEDO, vec3(0.002)) / brightest, vec3(0.45));
	vec3 shade = LIGHT_IS_DIRECTIONAL ? shade_tint.rgb * rich : vec3(0.0);
	DIFFUSE_LIGHT += mix(shade, vec3(1.0), lit) * LIGHT_COLOR / PI * reach * (1.0 - metalness * 0.3);
	float power = mix(8.0, 90.0, shine * shine);
	float highlight = smoothstep(0.45, 0.6, pow(clamp(dot(NORMAL, normalize(LIGHT + VIEW)), 0.0, 1.0), power)) * smoothstep(0.1, 0.35, shine) * (0.12 + shine * 0.45);
	SPECULAR_LIGHT += highlight * mix(vec3(1.0), ALBEDO * 2.2, metalness) * open * step(0.0, facing) * reach * LIGHT_COLOR / PI;
}
