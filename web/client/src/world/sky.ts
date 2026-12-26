import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from "three";
import type { Mood } from "@bumstars/shared";
import { shared } from "../render/materials.ts";

const FRAGMENT = /* glsl */ `
uniform sampler2D grain;
uniform vec3 zenith;
uniform vec3 horizon;
uniform vec3 sunColor;
uniform vec3 sunWay;
uniform float time;
varying vec3 vWay;
float cloudAt(vec2 spot) { return texture2D(grain, spot).a * 0.62 + texture2D(grain, spot * 3.3).a * 0.38; }
void main() {
  vec3 way = normalize(vWay);
  float up = way.y;
  vec3 color = mix(horizon, zenith, pow(clamp(up, 0.0, 1.0), 0.6));
  float sun = max(dot(way, sunWay), 0.0);
  color += sunColor * pow(sun, 24.0) * 0.22;
  color = mix(color, sunColor * 1.7, smoothstep(0.9972, 0.998, sun));
  if (up > 0.015) {
    vec2 spot = way.xz / (up + 0.22) * 0.13 + time * 0.0006;
    float shape = cloudAt(spot), below = cloudAt(spot + sunWay.xz * 0.02);
    float cover = smoothstep(0.565, 0.58, shape) * smoothstep(0.015, 0.12, up);
    // Two flat tones: lit tops and tinted bellies.
    vec3 cloud = mix(mix(horizon, zenith, 0.25) * 0.98 + 0.04, mix(vec3(1.0), sunColor, 0.35), smoothstep(0.012, -0.006, below - shape - 0.004));
    color = mix(color, cloud, cover * 0.92);
  }
  gl_FragColor = vec4(color, 1.0);
}`;

/** A clear cartoon sky with puffy clouds in two flat tones. Always centred on the camera. */
export class Sky extends Mesh {
  constructor(mood: Mood, sunWay: Vector3) {
    super(new SphereGeometry(900, 32, 20), new ShaderMaterial({
      side: BackSide, depthWrite: false,
      vertexShader: "varying vec3 vWay; void main() { vWay = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }",
      fragmentShader: FRAGMENT,
      uniforms: { grain: shared.grain, time: shared.time, zenith: { value: new Color(mood.zenith) }, horizon: { value: new Color(mood.horizon) }, sunColor: { value: new Color(mood.sun) }, sunWay: { value: sunWay } },
    }));
    this.frustumCulled = false;
    this.renderOrder = -1;
  }
}
