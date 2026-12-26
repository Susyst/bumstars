import { AdditiveBlending, type BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, RingGeometry, ShaderMaterial, SphereGeometry } from "three";
import type { Vec3 } from "@bumstars/shared";

const VERTEX = "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }";
const FRAGMENTS = {
  /** A blade's trail: bright at the outer edge, sweeping from one side to the other. */
  slash: "float head = share * 1.5; float tail = smoothstep(head - 0.75, head, vUv.x) * step(vUv.x, head); float edge = smoothstep(0.0, 0.75, vUv.y) * smoothstep(1.0, 0.93, vUv.y); a = tail * edge * (1.0 - share * share); c = mix(color, vec3(1.0), edge * 0.6) * 1.4;",
  ring: "a = smoothstep(0.0, 0.7, vUv.y) * smoothstep(1.0, 0.94, vUv.y) * (1.0 - share); c = color * 1.5;",
  warning: "float r = vUv.y; float line = smoothstep(0.93, 0.95, r); a = line * 0.95 + step(r, share) * 0.22 + smoothstep(0.02, 0.0, abs(r - share)) * 0.5; c = color * 1.25;",
  ball: "float edge = 1.0 - abs(dot(normalize(vN), normalize(vV))); a = (edge * edge * 0.9 + 0.25) * (1.0 - share); c = mix(vec3(1.0, 0.95, 0.8), color, share) * 1.5;",
  column: "a = (1.0 - share) * (0.45 + 0.55 * abs(dot(normalize(vN), normalize(vV)))) * smoothstep(1.0, 0.6, vUv.y); c = mix(vec3(1.0), color, 0.4 + share * 0.6) * 1.7;",
};
type Kind = keyof typeof FRAGMENTS;

const flat = (inner: number, from = 0, long = Math.PI * 2): BufferGeometry => {
  const shape = new RingGeometry(inner, 1, 48, 1, from, long), places = shape.getAttribute("position"), uv = shape.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) {
    const x = places.getX(i), y = places.getY(i), r = Math.hypot(x, y);
    uv.setXY(i, (((Math.atan2(y, x) - from + Math.PI * 4.0001) % (Math.PI * 2)) / long), inner > 0 ? (r - inner) / (1 - inner) : r);
  }
  // Lies on the ground, with the middle of a part ring towards +z.
  return shape.rotateX(-Math.PI / 2).rotateY(Math.PI);
};
const SHAPES: Record<Kind, BufferGeometry> = {
  slash: flat(0.45, (-60 * Math.PI) / 180 + Math.PI / 2, (120 * Math.PI) / 180), ring: flat(0.7), warning: flat(0), ball: new SphereGeometry(1, 24, 16), column: new CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0),
};

interface Flash { mesh: Mesh<BufferGeometry, ShaderMaterial>; kind: Kind; age: number; seconds: number; from: number; to: number; tall: number }

/** Short-lived shapes of light: sword trails, shock waves, warnings and beams. Used ones wait in a pool. */
export class Flashes extends Group {
  private readonly flashes: Flash[] = [];

  show(kind: Kind, at: Vec3, { color, seconds, from, to = from, tall = 1, yaw = 0, tilt = 0 }: { color: string; seconds: number; from: number; to?: number; tall?: number; yaw?: number; tilt?: number }): void {
    const flash = this.flashes.find((one) => one.kind === kind && one.age >= one.seconds) ?? this.make(kind);
    Object.assign(flash, { age: 0, seconds, from, to, tall });
    flash.mesh.position.set(at.x, at.y, at.z);
    flash.mesh.rotation.set(0, yaw, tilt, "YXZ");
    (flash.mesh.material.uniforms.color.value as Color).set(color);
    flash.mesh.visible = true;
  }

  private make(kind: Kind): Flash {
    const material = new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, ...(kind === "warning" ? {} : { blending: AdditiveBlending }), vertexShader: VERTEX,
      uniforms: { color: { value: new Color() }, share: { value: 0 } },
      fragmentShader: `uniform vec3 color; uniform float share; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vec3 c; float a; ${FRAGMENTS[kind]} gl_FragColor = vec4(c, clamp(a, 0.0, 1.0) * smoothstep(0.8, 5.0, length(vV))); }`,
    });
    const flash = { mesh: new Mesh(SHAPES[kind], material), kind, age: 0, seconds: 0, from: 1, to: 1, tall: 1 };
    flash.mesh.frustumCulled = false;
    flash.mesh.renderOrder = 5;
    this.flashes.push(flash);
    this.add(flash.mesh);
    return flash;
  }

  update(seconds: number): void {
    for (const flash of this.flashes) {
      flash.age += seconds;
      const share = flash.age / flash.seconds;
      flash.mesh.visible = share < 1;
      if (share >= 1) continue;
      const size = flash.from + (flash.to - flash.from) * (1 - (1 - share) ** 3);
      flash.mesh.scale.set(size, flash.kind === "ball" ? size : flash.tall, size);
      flash.mesh.material.uniforms.share.value = share;
    }
  }
}
