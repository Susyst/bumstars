import { Color, CylinderGeometry, DoubleSide, Mesh, ShaderMaterial } from "three";
import { shared } from "../render/materials.ts";

const FRAGMENT = /* glsl */ `
uniform float time;
varying vec2 vUv;
varying float vAway;
float hexagon(vec2 spot) {
  const vec2 STEP = vec2(1.0, 1.7320508);
  vec2 a = mod(spot, STEP) - STEP * 0.5, b = mod(spot + STEP * 0.5, STEP) - STEP * 0.5;
  vec2 near = abs(dot(a, a) < dot(b, b) ? a : b);
  return max(dot(near, vec2(0.5, 0.8660254)), near.x);
}
uniform vec3 color;
uniform float power;
void main() {
  float up = vUv.y, line = smoothstep(0.42, 0.48, hexagon(vec2(vUv.x * 90.0, up * 24.0)));
  float wave = 0.5 + 0.5 * sin(up * 22.0 - time * 2.5 + sin(vUv.x * 50.0) * 0.8);
  gl_FragColor = vec4(mix(color, vec3(1.3, 1.0, 1.3), line * 0.45), (0.2 + line * 0.45 + wave * 0.12) * (1.0 - smoothstep(0.25, 1.0, up)) * mix(1.0, 0.22, smoothstep(12.0, 60.0, vAway)) * power);
}`;

const shape = new CylinderGeometry(1, 1, 1, 96, 1, true);
shape.translate(0, 0.5, 0);

/** The closing wall of energy: glowing hexagons that brighten where waves pass. */
export class StormView extends Mesh<CylinderGeometry, ShaderMaterial> {
  constructor() {
    super(shape, new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, uniforms: { time: shared.time, color: { value: new Color("#e0409c") }, power: { value: 1 } }, fragmentShader: FRAGMENT,
      vertexShader: "varying vec2 vUv; varying float vAway; void main() { vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vAway = length(p.xyz); gl_Position = projectionMatrix * p; }",
    }));
    this.position.y = -6;
    this.frustumCulled = false;
    this.renderOrder = 2;
  }

  /** Stays faint until it starts to close in on a map of this size. */
  update(radius: number | undefined, mapRadius: number): void {
    this.visible = radius !== undefined;
    if (radius === undefined) return;
    this.material.uniforms.power.value = radius > mapRadius ? 0.35 : 1;
    this.scale.set(Math.max(radius, 0.1), 34, Math.max(radius, 0.1));
  }
}
