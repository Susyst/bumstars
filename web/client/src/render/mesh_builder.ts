import { BufferAttribute, BufferGeometry, Color, Matrix4, Vector3 } from "three";
import { PAINTS } from "@bumstars/shared";
import { surfaceOf } from "./materials.ts";

/** Builds one painted mesh out of simple shapes, in the same format as the models. */
export class MeshBuilder {
  private readonly places: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];
  private readonly corners: number[] = [];
  private rgb = [255, 255, 255, 0];
  /** Everything added is moved by this first. */
  matrix = new Matrix4();

  paint(name: string): this {
    const { r, g, b } = new Color().setStyle(PAINTS[name].color, "");
    this.rgb = [r * 255, g * 255, b * 255, surfaceOf(name)];
    return this;
  }

  at(x: number, y: number, z: number, yaw = 0): this {
    this.matrix.makeRotationY(yaw).setPosition(x, y, z);
    return this;
  }

  quad(a: number[], b: number[], c: number[], d: number[]): this {
    const [pa, pb, pc, pd] = [a, b, c, d].map(([x, y, z]) => new Vector3(x, y, z));
    // From the diagonals, so that a corner may be folded together.
    const normal = pc.clone().sub(pa).cross(pd.clone().sub(pb)).normalize();
    const first = this.places.length / 3;
    for (const point of [pa, pb, pc, pd]) this.point(point, normal);
    this.corners.push(first, first + 1, first + 2, first, first + 2, first + 3);
    return this;
  }

  box(x: number, y: number, z: number, wide: number, tall: number, deep: number): this {
    const [l, r, b, t, k, f] = [x - wide / 2, x + wide / 2, y - tall / 2, y + tall / 2, z - deep / 2, z + deep / 2];
    this.quad([l, t, f], [r, t, f], [r, t, k], [l, t, k]).quad([l, b, k], [r, b, k], [r, b, f], [l, b, f]);
    this.quad([l, b, f], [r, b, f], [r, t, f], [l, t, f]).quad([r, b, k], [l, b, k], [l, t, k], [r, t, k]);
    return this.quad([r, b, f], [r, b, k], [r, t, k], [r, t, f]).quad([l, b, k], [l, b, f], [l, t, f], [l, t, k]);
  }

  /** A flat ring or disc facing up. */
  ring(y: number, inner: number, outer: number, sides = 64): this {
    for (let i = 0; i < sides; i++) {
      const [a, b] = [i, i + 1].map((k) => (k / sides) * Math.PI * 2);
      const at = (angle: number, radius: number) => [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
      this.quad(at(a, inner), at(a, outer), at(b, outer), at(b, inner));
    }
    return this;
  }

  /** The outside of an upright round wall, or the inside with inward. */
  wall(low: number, high: number, radiusLow: number, radiusHigh = radiusLow, sides = 64, inward = false): this {
    for (let i = 0; i < sides; i++) {
      const [a, b] = [i, i + 1].map((k) => (k / sides) * Math.PI * 2);
      const at = (angle: number, radius: number, y: number) => [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
      if (inward) this.quad(at(b, radiusLow, low), at(a, radiusLow, low), at(a, radiusHigh, high), at(b, radiusHigh, high));
      else this.quad(at(a, radiusLow, low), at(b, radiusLow, low), at(b, radiusHigh, high), at(a, radiusHigh, high));
    }
    return this;
  }

  get isEmpty(): boolean { return this.places.length === 0; }

  build(): BufferGeometry {
    const geometry = new BufferGeometry(), count = this.places.length / 3;
    const rest = new Float32Array(count * 2), more = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      rest.set([this.places[i * 3] * 0.25, this.places[i * 3 + 1] * 0.25], i * 2);
      more.set([this.places[i * 3 + 2] * 0.25, 0.5], i * 2);
    }
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.places), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(this.normals), 3));
    geometry.setAttribute("color", new BufferAttribute(new Uint8Array(this.colors), 4, true));
    geometry.setAttribute("uv", new BufferAttribute(rest, 2));
    geometry.setAttribute("uv1", new BufferAttribute(more, 2));
    geometry.setIndex(this.corners);
    return geometry;
  }

  private point(place: Vector3, normal: Vector3): void {
    const p = place.applyMatrix4(this.matrix), n = normal.clone().transformDirection(this.matrix);
    this.places.push(p.x, p.y, p.z);
    this.normals.push(n.x, n.y, n.z);
    this.colors.push(...this.rgb);
  }
}
