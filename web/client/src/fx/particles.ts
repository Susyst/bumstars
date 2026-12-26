import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Points, ShaderMaterial } from "three";
import type { Vec3 } from "@bumstars/shared";

const MOST = 900;

interface Burst { count: number; speed: number; size: number; seconds: number; color: string; to?: string; up?: number; gravity?: number; spread?: number; glow?: number }

/** Cartoon puffs and sparks. All of them are one draw call. */
export class Particles extends Points<BufferGeometry, ShaderMaterial> {
  private readonly places = new Float32Array(MOST * 3);
  private readonly tints = new Float32Array(MOST * 4);
  private readonly sizes = new Float32Array(MOST);
  private readonly velocities = new Float32Array(MOST * 3);
  private readonly lives = Array.from({ length: MOST }, () => ({ age: 1, seconds: 0, size: 0, gravity: 0, from: new Color(), to: new Color() }));
  private next = 0;

  constructor() {
    const geometry = new BufferGeometry();
    super(geometry, new ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { viewHeight: { value: 720 } },
      vertexShader: `attribute vec4 tint; attribute float size; attribute float turn; uniform float viewHeight; varying vec4 vTint; varying float vTurn;
        void main() { vTint = tint; vTurn = turn;  vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = size * projectionMatrix[1][1] * viewHeight * 0.5 / max(-p.z, 1.2); }`,
      fragmentShader: `varying vec4 vTint; varying float vTurn;
        /** How far a point is inside a little cloud made of four balls. */
        float cloud(vec2 at) {
          float inside = 0.27 - length(at);
          for (int i = 0; i < 3; i++) { float a = vTurn + float(i) * 2.2; inside = max(inside, 0.2 - 0.03 * float(i) - length(at - 0.24 * vec2(cos(a), sin(a)))); }
          return inside;
        }
        void main() {
          vec2 at = gl_PointCoord - 0.5; float inside = cloud(at);
          if (inside < 0.0) discard;
          // Two flat tones make a puff look drawn.
          gl_FragColor = vec4(vTint.rgb * mix(0.84, 1.0, smoothstep(0.0, 0.03, cloud(at + vec2(0.05, 0.08)))), vTint.a * smoothstep(0.0, 0.03, inside));
        }`,
    }));
    geometry.setAttribute("position", new BufferAttribute(this.places, 3).setUsage(DynamicDrawUsage));
    geometry.setAttribute("tint", new BufferAttribute(this.tints, 4).setUsage(DynamicDrawUsage));
    geometry.setAttribute("size", new BufferAttribute(this.sizes, 1).setUsage(DynamicDrawUsage));
    geometry.setAttribute("turn", new BufferAttribute(Float32Array.from({ length: MOST }, () => Math.random() * 6.3), 1));
    this.onBeforeRender = (renderer) => { this.material.uniforms.viewHeight.value = renderer.getRenderTarget()?.height ?? renderer.domElement.height; };
    this.frustumCulled = false;
    this.renderOrder = 4;
  }

  burst(at: Vec3, { count, speed, size, seconds, color, to = color, up = 0, gravity = 0, spread = 0.2, glow = 1 }: Burst): void {
    for (let i = 0; i < count; i++) {
      const n = (this.next = (this.next + 1) % MOST), angle = Math.random() * Math.PI * 2, lift = Math.random() * 2 - 1, flat = Math.sqrt(1 - lift * lift), power = speed * (0.45 + Math.random() * 0.55);
      const offset = () => (Math.random() * 2 - 1) * spread;
      this.places.set([at.x + offset(), at.y + offset() * 0.6, at.z + offset()], n * 3);
      this.velocities.set([Math.cos(angle) * flat * power, lift * power * 0.7 + up, Math.sin(angle) * flat * power], n * 3);
      const life = this.lives[n];
      Object.assign(life, { age: 0, seconds: seconds * (0.7 + Math.random() * 0.6), size: size * (0.6 + Math.random() * 0.8), gravity });
      life.from.set(color).multiplyScalar(glow);
      life.to.set(to).multiplyScalar(glow);
    }
  }

  update(seconds: number): void {
    const color = new Color(), drag = Math.exp(-3.2 * seconds);
    this.lives.forEach((life, n) => {
      life.age += seconds;
      const share = life.seconds > 0 ? life.age / life.seconds : 1;
      if (share >= 1) {
        this.sizes[n] = 0;
        return;
      }
      for (let axis = 0; axis < 3; axis++) {
        this.velocities[n * 3 + axis] *= drag;
        this.places[n * 3 + axis] += this.velocities[n * 3 + axis] * seconds;
      }
      this.velocities[n * 3 + 1] -= life.gravity * seconds;
      this.sizes[n] = life.size * Math.min(1, share * 8) * (1 - share * share);
      color.copy(life.from).lerp(life.to, share);
      this.tints.set([color.r, color.g, color.b, Math.min(1, (1 - share) * 3)], n * 4);
    });
    for (const name of ["position", "tint", "size"]) this.geometry.getAttribute(name).needsUpdate = true;
  }
}
