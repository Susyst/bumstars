// Shared by every solid surface: one crisp step between sunlight and shade, plus a small clean highlight.
// The including shader sets shade_tint and shine.

void light() {
	float facing = dot(NORMAL, LIGHT);
	float reach = LIGHT_IS_DIRECTIONAL ? 1.0 : ATTENUATION;
	float open = LIGHT_IS_DIRECTIONAL ? smoothstep(0.25, 0.6, ATTENUATION) : 1.0;
	float lit = smoothstep(-0.02, 0.06, facing) * open;
	vec3 shade = LIGHT_IS_DIRECTIONAL ? shade_tint.rgb : vec3(0.0);
	DIFFUSE_LIGHT += mix(shade, vec3(1.0), lit) * LIGHT_COLOR / PI * reach;
	float highlight = pow(clamp(dot(NORMAL, normalize(LIGHT + VIEW)), 0.0, 1.0), mix(24.0, 90.0, shine));
	SPECULAR_LIGHT += smoothstep(0.45, 0.62, highlight) * shine * 0.45 * lit * LIGHT_COLOR / PI;
}
