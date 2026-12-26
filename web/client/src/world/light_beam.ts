import { AdditiveBlending, Color, CylinderGeometry, DoubleSide, Mesh, ShaderMaterial } from "three";

const shape = new CylinderGeometry(0.55, 0.55, 1, 20, 1, true).translate(0, 0.5, 0);
const made = new Map<string, ShaderMaterial>();

function material(color: string): ShaderMaterial {
  let found = made.get(color);
  if (!found) {
    found = new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { color: { value: new Color(color) } },
      vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
      fragmentShader: "uniform vec3 color; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { float edge = abs(dot(vN, vV)); gl_FragColor = vec4(color, edge * edge * pow(1.0 - vUv.y, 1.6) * 0.6); }",
    });
    made.set(color, found);
  }
  return found;
}

/** A soft column of light that fades upwards, so that things on the ground can be seen from far away. */
export class LightBeam extends Mesh {
  constructor(color: string, tall: number, wide = 1) {
    super(shape, material(color));
    this.scale.set(wide, tall, wide);
    this.renderOrder = 3;
  }
}
