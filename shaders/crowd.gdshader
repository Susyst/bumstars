shader_type spatial;
// Spectators: painted like everything else, but shirts (marked by a glow of -1) take the colour of each instance. They bounce as they cheer.

uniform vec4 shade_tint : source_color = vec4(0.52, 0.57, 0.78, 1.0);
varying vec3 shirt;
varying float shine;

void vertex() {
	shirt = INSTANCE_CUSTOM.rgb;
	float mood = INSTANCE_CUSTOM.a * 6.283;
	VERTEX.y += max(sin(TIME * (3.5 + INSTANCE_CUSTOM.a * 2.5) + mood), 0.0) * 0.16 * step(0.45, fract(mood * 3.7));
	VERTEX.x += sin(TIME * 1.3 + mood) * 0.03 * VERTEX.y;
}

void fragment() {
	ALBEDO = UV.y < -0.5 ? shirt : COLOR.rgb;
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
	shine = 0.0;
}

#include "res://shaders/toon_light.gdshaderinc"
