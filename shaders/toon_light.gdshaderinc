// Shared by every solid surface: rounded shading with a clear shadow side, and highlights that depend on the material.
// The including shader sets shade_tint, shine (0 cloth, 1 polished) and metalness.

void light() {
	float facing = dot(NORMAL, LIGHT);
	float reach = LIGHT_IS_DIRECTIONAL ? 1.0 : ATTENUATION;
	float open = LIGHT_IS_DIRECTIONAL ? smoothstep(0.15, 0.75, ATTENUATION) : 1.0;
	// A soft ramp with a firm edge near the shadow line keeps forms readable from far away.
	float lit = (smoothstep(-0.12, 0.95, facing) * 0.62 + smoothstep(-0.02, 0.16, facing) * 0.38) * open;
	vec3 shade = LIGHT_IS_DIRECTIONAL ? shade_tint.rgb : vec3(0.0);
	DIFFUSE_LIGHT += mix(shade, vec3(1.0), lit) * LIGHT_COLOR / PI * reach * (1.0 - metalness * 0.45);
	float power = mix(6.0, 140.0, shine * shine);
	float highlight = pow(clamp(dot(NORMAL, normalize(LIGHT + VIEW)), 0.0, 1.0), power) * shine * (0.35 + shine * 1.6);
	SPECULAR_LIGHT += highlight * mix(vec3(1.0), ALBEDO * 2.2, metalness) * open * step(0.0, facing) * reach * LIGHT_COLOR / PI;
}
