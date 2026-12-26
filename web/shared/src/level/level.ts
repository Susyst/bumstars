import { clamp, length, lerp, radians, sub, vec, type Vec3 } from "../math.ts";
import type { MapSpec, Piece, PoolSpec } from "./map_spec.ts";
import { Box, Pillar, Slope, type Solid } from "./solids.ts";
import { Terrain } from "./terrain.ts";

/** How high feet can step up without jumping. */
export const STEP = 0.55;
const CELL = 8;
const GATE_POSTS = 4.1;

/** Everything about a map that matters for walking, seeing and shooting. Knows nothing about pictures. */
export class Level {
  readonly terrain?: Terrain;
  readonly solids: Solid[] = [];
  private readonly buckets = new Map<string, Solid[]>();

  constructor(readonly spec: MapSpec) {
    if (spec.ground) this.terrain = new Terrain(spec.ground, spec.radius, spec.seed);
    for (const piece of spec.pieces) for (const solid of solidsOf(piece)) this.add(solid);
  }

  add(solid: Solid): void {
    this.solids.push(solid);
    this.eachBucket(solid, (key) => {
      const bucket = this.buckets.get(key);
      if (bucket) bucket.push(solid);
      else this.buckets.set(key, [solid]);
    });
  }

  remove(solid: Solid): void {
    this.solids.splice(this.solids.indexOf(solid), 1);
    this.eachBucket(solid, (key) => {
      const bucket = this.buckets.get(key)!;
      bucket.splice(bucket.indexOf(solid), 1);
    });
  }

  landAt(x: number, z: number): number {
    return this.terrain?.heightAt(x, z) ?? -Infinity;
  }

  /** The highest thing to stand on at a place, for someone whose feet are at this height. */
  groundAt(x: number, z: number, feet: number): number {
    let best = this.landAt(x, z);
    for (const solid of this.near(x, z)) {
      if (solid.low > feet + STEP) continue;
      const top = solid.topAt(x, z);
      if (top !== undefined && top <= feet + STEP && top > best) best = top;
    }
    return best;
  }

  /** The uppermost surface, for putting things on the map. */
  surfaceAt(x: number, z: number): number {
    return this.groundAt(x, z, 1000);
  }

  /** Moves a standing body sideways, sliding along whatever is in its way. */
  slide(from: Vec3, x: number, z: number, radius: number, tall: number): { x: number; z: number } {
    const land = this.landAt(x, z), far = Math.hypot(x - from.x, z - from.z);
    if (land > from.y + Math.max(0.12, far * 1.15) && land > this.landAt(from.x, from.z) + far * 1.15) {
      // Too steep to walk up: try each direction alone.
      const climbs = (cx: number, cz: number) => this.landAt(cx, cz) > from.y + Math.max(0.12, far * 1.15);
      if (!climbs(x, from.z)) z = from.z;
      else if (!climbs(from.x, z)) x = from.x;
      else return { x: from.x, z: from.z };
    }
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const solid of this.near(x, z)) {
        if (solid.high <= from.y + STEP && !(solid instanceof Slope)) continue;
        if (solid.low >= from.y + tall || solid.high <= from.y) continue;
        const push = solid.pushOut(x, z, radius, from.y, STEP);
        if (push) {
          x += push.x;
          z += push.z;
          moved = true;
        }
      }
      if (!moved) break;
    }
    const out = Math.hypot(x, z), limit = this.spec.radius - radius;
    return out > limit ? { x: (x / out) * limit, z: (z / out) * limit } : { x, z };
  }

  /** The lowest ceiling over someone's head, for bumping into decks from below. */
  ceilingAt(x: number, z: number, head: number): number {
    let best = Infinity;
    for (const solid of this.near(x, z)) {
      if (!(solid instanceof Slope) && solid.low >= head - 0.3 && solid.low < best && solid.topAt(x, z) !== undefined) best = solid.low;
    }
    return best;
  }

  /** Where a line first hits the land or a solid thing: the place and the share of the way, or undefined. */
  trace(from: Vec3, to: Vec3): { point: Vec3; share: number; solid?: Solid } | undefined {
    let share = this.traceLand(from, to);
    let hit: Solid | undefined;
    for (const solid of this.alongLine(from, to)) {
      const at = solid.hitBy(from, to);
      if (at !== undefined && at < share) {
        share = at;
        hit = solid;
      }
    }
    if (share > 1) return undefined;
    return { point: vec(lerp(from.x, to.x, share), lerp(from.y, to.y, share), lerp(from.z, to.z, share)), share, solid: hit };
  }

  canSee(from: Vec3, to: Vec3): boolean {
    return this.trace(from, to) === undefined;
  }

  poolAt(place: Vec3): PoolSpec | undefined {
    return this.spec.pools.find((pool) => place.y < pool.level && poolDistance(pool, place.x, place.z) <= pool.radius);
  }

  private traceLand(from: Vec3, to: Vec3): number {
    if (!this.terrain) return 2;
    const steps = Math.max(1, Math.ceil(length(sub(to, from)) / 0.7));
    let before = 0;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (lerp(from.y, to.y, t) < this.landAt(lerp(from.x, to.x, t), lerp(from.z, to.z, t))) return lerp(before, t, 0.5);
      before = t;
    }
    return 2;
  }

  private near(x: number, z: number): Solid[] {
    return this.buckets.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? [];
  }

  private alongLine(from: Vec3, to: Vec3): Set<Solid> {
    const found = new Set<Solid>();
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / (CELL * 0.4)) + 1;
    for (let i = 0; i <= steps; i++) for (const solid of this.near(lerp(from.x, to.x, i / steps), lerp(from.z, to.z, i / steps))) found.add(solid);
    return found;
  }

  private eachBucket(solid: Solid, visit: (key: string) => void): void {
    const reach = solid.reach + 1;
    for (let bx = Math.floor((solid.x - reach) / CELL); bx <= Math.floor((solid.x + reach) / CELL); bx++) {
      for (let bz = Math.floor((solid.z - reach) / CELL); bz <= Math.floor((solid.z + reach) / CELL); bz++) visit(`${bx},${bz}`);
    }
  }
}

export function poolDistance(pool: PoolSpec, x: number, z: number): number {
  const dx = (pool.to?.x ?? pool.x) - pool.x, dz = (pool.to?.z ?? pool.z) - pool.z, long = dx * dx + dz * dz;
  const along = long > 0 ? clamp(((x - pool.x) * dx + (z - pool.z) * dz) / long, 0, 1) : 0;
  return Math.hypot(x - pool.x - dx * along, z - pool.z - dz * along);
}

/** What each kind of piece puts in the way. Scenery pieces return nothing. */
function solidsOf(piece: Piece): Solid[] {
  const yaw = "yaw" in piece ? radians(piece.yaw ?? 0) : 0;
  switch (piece.type) {
    case "prop":
      if (piece.box) return [new Box(piece.x, piece.z, piece.y - 0.5, piece.y + piece.box[1], piece.box[0] / 2, piece.box[2] / 2, yaw)];
      return piece.round ? [new Pillar(piece.x, piece.z, piece.y - 0.5, piece.y + piece.round[1], piece.round[0])] : [];
    case "deck":
      return piece.radius
        ? [new Pillar(piece.x, piece.z, piece.y - piece.height, piece.y, piece.radius)]
        : [new Box(piece.x, piece.z, piece.y - piece.height, piece.y, piece.size![0] / 2, piece.size![1] / 2, yaw)];
    case "stairs":
      return [new Slope(piece.x, piece.z, piece.y, piece.y + piece.height, piece.width / 2, piece.length, yaw)];
    case "rail": {
      const dx = piece.to[0] - piece.from[0], dz = piece.to[1] - piece.from[1];
      return [new Box((piece.from[0] + piece.to[0]) / 2, (piece.from[1] + piece.to[1]) / 2, piece.y, piece.y + (piece.height ?? 1.05), 0.12, Math.hypot(dx, dz) / 2, Math.atan2(dx, dz))];
    }
    case "building":
      return [new Box(piece.x, piece.z, piece.y - 2, piece.y + piece.size[1], piece.size[0] / 2, piece.size[2] / 2, yaw)];
    case "gate": {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      return [-GATE_POSTS, GATE_POSTS].map((side) => new Box(piece.x + side * c, piece.z - side * s, piece.y, piece.y + 8, 1.3, 1.3, yaw));
    }
    case "station":
      return [new Box(piece.x, piece.z, piece.y, piece.y + 2.4, 1.2, 0.8, yaw)];
    default:
      return [];
  }
}
