import { clamp, turned, type Vec3 } from "../math.ts";

/** Something that stands in the way. All of them can be asked for their top, their side and what a line hits. */
export abstract class Solid {
  /** How far it reaches from its middle, for quick checks. */
  abstract readonly reach: number;

  constructor(readonly x: number, readonly z: number, readonly low: number, readonly high: number) {}

  /** The height of its upper side at a place, or undefined when the place is not over it. */
  abstract topAt(x: number, z: number): number | undefined;
  /** How far, and which way, a circle must move to be outside. */
  abstract pushOut(x: number, z: number, radius: number, feet: number, step: number): { x: number; z: number } | undefined;
  /** The share of the line from a to b after which it is hit, or undefined. */
  abstract hitBy(a: Vec3, b: Vec3): number | undefined;
}

/** A turned box, such as a container, a wall or a deck. */
export class Box extends Solid {
  readonly reach: number;

  constructor(x: number, z: number, low: number, high: number, readonly halfX: number, readonly halfZ: number, readonly yaw: number) {
    super(x, z, low, high);
    this.reach = Math.hypot(halfX, halfZ);
  }

  topAt(x: number, z: number): number | undefined {
    const at = turned(x - this.x, z - this.z, -this.yaw);
    return Math.abs(at.x) <= this.halfX && Math.abs(at.z) <= this.halfZ ? this.high : undefined;
  }

  pushOut(x: number, z: number, radius: number): { x: number; z: number } | undefined {
    const at = turned(x - this.x, z - this.z, -this.yaw);
    const near = { x: clamp(at.x, -this.halfX, this.halfX), z: clamp(at.z, -this.halfZ, this.halfZ) };
    const dx = at.x - near.x, dz = at.z - near.z, away = Math.hypot(dx, dz);
    if (away >= radius) return undefined;
    if (away > 1e-5) return turned((dx / away) * (radius - away), (dz / away) * (radius - away), this.yaw);
    // The middle is inside: leave through the nearest side.
    const outX = this.halfX - Math.abs(at.x) + radius, outZ = this.halfZ - Math.abs(at.z) + radius;
    return outX < outZ ? turned(Math.sign(at.x || 1) * outX, 0, this.yaw) : turned(0, Math.sign(at.z || 1) * outZ, this.yaw);
  }

  hitBy(a: Vec3, b: Vec3): number | undefined {
    const from = turned(a.x - this.x, a.z - this.z, -this.yaw), to = turned(b.x - this.x, b.z - this.z, -this.yaw);
    let enter = 0, leave = 1;
    for (const [start, end, low, high] of [[from.x, to.x, -this.halfX, this.halfX], [from.z, to.z, -this.halfZ, this.halfZ], [a.y, b.y, this.low, this.high]]) {
      const way = end - start;
      if (Math.abs(way) < 1e-9) {
        if (start < low || start > high) return undefined;
        continue;
      }
      const t1 = (low - start) / way, t2 = (high - start) / way;
      enter = Math.max(enter, Math.min(t1, t2));
      leave = Math.min(leave, Math.max(t1, t2));
      if (enter > leave) return undefined;
    }
    return enter;
  }
}

/** A round pillar, such as a tree trunk or a round deck. */
export class Pillar extends Solid {
  readonly reach: number;

  constructor(x: number, z: number, low: number, high: number, readonly radius: number) {
    super(x, z, low, high);
    this.reach = radius;
  }

  topAt(x: number, z: number): number | undefined {
    return Math.hypot(x - this.x, z - this.z) <= this.radius ? this.high : undefined;
  }

  pushOut(x: number, z: number, radius: number): { x: number; z: number } | undefined {
    const dx = x - this.x, dz = z - this.z, away = Math.hypot(dx, dz), wanted = this.radius + radius;
    if (away >= wanted) return undefined;
    return away > 1e-5 ? { x: (dx / away) * (wanted - away), z: (dz / away) * (wanted - away) } : { x: wanted, z: 0 };
  }

  hitBy(a: Vec3, b: Vec3): number | undefined {
    const dx = b.x - a.x, dz = b.z - a.z, fx = a.x - this.x, fz = a.z - this.z;
    const inside = fx * fx + fz * fz <= this.radius * this.radius;
    if (inside && a.y >= this.low && a.y <= this.high) return 0;
    const qa = dx * dx + dz * dz, qb = 2 * (fx * dx + fz * dz), qc = fx * fx + fz * fz - this.radius * this.radius;
    const root = qb * qb - 4 * qa * qc;
    if (!inside && qa > 1e-9 && root >= 0) {
      const t = (-qb - Math.sqrt(root)) / (2 * qa);
      const y = a.y + (b.y - a.y) * t;
      if (t >= 0 && t <= 1 && y >= this.low && y <= this.high) return t;
    }
    // Through the lid or the bottom.
    for (const level of [this.high, this.low]) {
      const t = (level - a.y) / (b.y - a.y || 1e-9);
      if (t >= 0 && t <= 1 && Math.hypot(a.x + dx * t - this.x, a.z + dz * t - this.z) <= this.radius) return t;
    }
    return undefined;
  }
}

/** Stairs: feet walk on a smooth slope that climbs towards their back (-z when yaw is 0). */
export class Slope extends Solid {
  readonly reach: number;

  /** x, z is the middle of the lowest edge. */
  constructor(readonly footX: number, readonly footZ: number, low: number, high: number, readonly halfX: number, readonly long: number, readonly yaw: number) {
    const middle = turned(0, -long / 2, yaw);
    super(footX + middle.x, footZ + middle.z, low, high);
    this.reach = Math.hypot(halfX, long / 2);
  }

  topAt(x: number, z: number): number | undefined {
    const at = turned(x - this.footX, z - this.footZ, -this.yaw);
    if (Math.abs(at.x) > this.halfX || at.z > 0 || at.z < -this.long) return undefined;
    return this.low + ((this.high - this.low) * -at.z) / this.long;
  }

  pushOut(x: number, z: number, radius: number, feet: number, step: number): { x: number; z: number } | undefined {
    const at = turned(x - this.footX, z - this.footZ, -this.yaw);
    if (Math.abs(at.x) >= this.halfX + radius || at.z > 0 || at.z <= -this.long - radius) return undefined;
    const height = this.low + ((this.high - this.low) * clamp(-at.z, 0, this.long)) / this.long;
    if (height <= feet + step) return undefined;
    const outX = this.halfX - Math.abs(at.x) + radius, outZ = at.z + this.long + radius;
    return outX < outZ ? turned(Math.sign(at.x || 1) * outX, 0, this.yaw) : turned(0, -outZ, this.yaw);
  }

  hitBy(a: Vec3, b: Vec3): number | undefined {
    const steps = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / 0.4));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, y = a.y + (b.y - a.y) * t;
      const top = this.topAt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t);
      if (top !== undefined && y < top && y > this.low) return t;
    }
    return undefined;
  }
}
