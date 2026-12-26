import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, NormalBlending, Points, ShaderMaterial, Vector3 } from "three";
import { shared } from "../render/materials.ts";

const COUNT = 420;
const ROOM = 44;

/** Embers that rise or snow that falls, always around the camera. */
export class Sparks extends Points<BufferGeometry, ShaderMaterial> {
  constructor(color: string) {
    const snow = color === "#ffffff", geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(COUNT * 3).map(() => Math.random() * ROOM), 3));
    super(geometry, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: snow ? NormalBlending : AdditiveBlending,
      uniforms: { time: shared.time, color: { value: new Color(color) }, middle: { value: new Vector3() }, fall: { value: snow ? -1.6 : 1.1 }, size: { value: snow ? 60 : 44 } },
      vertexShader: `uniform float time; uniform vec3 middle; uniform float fall; uniform float size; varying float vShow;
        void main() {
          vec3 p = position + vec3(sin(time * 0.7 + position.y) * 1.2, time * fall * (0.7 + fract(position.x) * 0.6), cos(time * 0.5 + position.x) * 1.2);
          p = mod(p - middle, ${ROOM}.0) - ${ROOM / 2}.0;
          vShow = 1.0 - smoothstep(14.0, 21.0, length(p));
          vec4 at = viewMatrix * vec4(p + middle, 1.0);
          gl_PointSize = size * (0.5 + fract(position.z)) / max(-at.z, 1.0);
          gl_Position = projectionMatrix * at;
        }`,
      fragmentShader: "uniform vec3 color; varying float vShow; void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(color, smoothstep(0.5, 0.25, r) * vShow * 0.9); }",
    }));
    this.frustumCulled = false;
  }

  follow(camera: Vector3): void {
    (this.material.uniforms.middle.value as Vector3).copy(camera);
  }
}
