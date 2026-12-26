import { BoxGeometry, Color, InstancedMesh, Matrix4, Quaternion, ShaderMaterial, Vector3 } from "three";
import type { Level, Vec3 } from "@bumstars/shared";

const MOST = 90;
const LIFE = 3.5;

interface Shard { place: Vector3; velocity: Vector3; turn: Quaternion; spin: Vector3; size: Vector3; age: number }

/** Three flat tones by which way a side faces, like the rest of the comic look. */
const chipMaterial = (): ShaderMaterial => new ShaderMaterial({
  vertexShader: `varying vec3 vPaint;
    void main() {
      vec3 n = normalize(mat3(instanceMatrix) * normal);
      vPaint = instanceColor * (n.y > 0.4 ? 1.0 : n.x > 0.0 ? 0.8 : 0.6);
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: "varying vec3 vPaint; void main() { gl_FragColor = vec4(vPaint, 1.0); }",
});

/** Chips that fly off things, bounce on the ground and shrink away. */
export class Shards extends InstancedMesh {
  private readonly shards: Shard[] = [];
  private next = 0;

  constructor(private readonly level: Level) {
    super(new BoxGeometry(1, 1, 1), chipMaterial(), MOST);
    const hidden = new Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MOST; i++) {
      this.setMatrixAt(i, hidden);
      this.setColorAt(i, new Color());
      this.shards.push({ place: new Vector3(), velocity: new Vector3(), turn: new Quaternion(), spin: new Vector3(), size: new Vector3(), age: LIFE });
    }
    this.frustumCulled = false;
    this.castShadow = true;
  }

  burst(at: Vec3, colors: string[], count: number, power: number): void {
    const spread = (size: number) => (Math.random() * 2 - 1) * size;
    for (let i = 0; i < count; i++) {
      const n = (this.next = (this.next + 1) % MOST), shard = this.shards[n];
      shard.place.set(at.x + spread(0.5), at.y + spread(0.4), at.z + spread(0.5));
      shard.velocity.set(spread(power), power * (0.5 + Math.random() * 0.8), spread(power));
      shard.spin.set(spread(9), spread(9), spread(9));
      shard.size.set(0.12 + Math.random() * 0.34, 0.08 + Math.random() * 0.2, 0.12 + Math.random() * 0.34);
      shard.age = Math.random() * 0.6;
      this.setColorAt(n, new Color(colors[i % colors.length]));
    }
    this.instanceColor!.needsUpdate = true;
  }

  update(seconds: number): void {
    const place = new Matrix4(), size = new Vector3(), step = new Quaternion();
    this.shards.forEach((shard, n) => {
      if (shard.age >= LIFE) return;
      shard.age += seconds;
      shard.velocity.y -= 24 * seconds;
      shard.place.addScaledVector(shard.velocity, seconds);
      const ground = this.level.groundAt(shard.place.x, shard.place.z, shard.place.y + 0.4) + shard.size.y / 2;
      if (shard.place.y < ground && shard.velocity.y < 0) {
        shard.place.y = ground;
        shard.velocity.set(shard.velocity.x * 0.55, shard.velocity.y < -2 ? shard.velocity.y * -0.35 : 0, shard.velocity.z * 0.55);
        shard.spin.multiplyScalar(0.5);
      }
      shard.turn.multiply(step.set(shard.spin.x * seconds * 0.5, shard.spin.y * seconds * 0.5, shard.spin.z * seconds * 0.5, 1).normalize());
      this.setMatrixAt(n, place.compose(shard.place, shard.turn, size.copy(shard.size).multiplyScalar(Math.min(1, Math.max(0, LIFE - shard.age) * 2))));
    });
    this.instanceMatrix.needsUpdate = true;
  }
}
