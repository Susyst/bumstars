/** Small helpers for places, directions and chance. */

export interface Vec3 { x: number; y: number; z: number }

export const vec = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z });
export const add = (a: Vec3, b: Vec3): Vec3 => vec(a.x + b.x, a.y + b.y, a.z + b.z);
export const sub = (a: Vec3, b: Vec3): Vec3 => vec(a.x - b.x, a.y - b.y, a.z - b.z);
export const scale = (a: Vec3, by: number): Vec3 => vec(a.x * by, a.y * by, a.z * by);
export const length = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);
export const distance = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const flatDistance = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
export const clamp = (value: number, low: number, high: number): number => Math.min(Math.max(value, low), high);
export const lerp = (a: number, b: number, share: number): number => a + (b - a) * share;
export const radians = (degrees: number): number => (degrees * Math.PI) / 180;

export const smoothstep = (from: number, to: number, value: number): number => {
  const t = clamp((value - from) / (to - from || 1e-9), 0, 1);
  return t * t * (3 - 2 * t);
};

export const normalized = (a: Vec3): Vec3 => {
  const size = length(a);
  return size > 1e-6 ? scale(a, 1 / size) : vec();
};

/** Moves a value towards a goal without passing it. */
export const approach = (value: number, goal: number, step: number): number =>
  Math.abs(goal - value) <= step ? goal : value + Math.sign(goal - value) * step;

/** The shortest way from one angle to another. */
export const angleBetween = (from: number, to: number): number => {
  const turn = (to - from) % (Math.PI * 2);
  return ((2 * turn) % (Math.PI * 2)) - turn;
};

/** Turns a flat offset by a yaw, the same way models are turned: yaw 0 looks along +z. */
export const turned = (x: number, z: number, yaw: number): { x: number; z: number } => {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { x: x * c + z * s, z: -x * s + z * c };
};

export const facing = (yaw: number): Vec3 => vec(Math.sin(yaw), 0, Math.cos(yaw));

/** Chance that can be repeated: the same seed gives the same numbers. */
export class Random {
  private state: number;

  constructor(seed = Math.floor(Math.random() * 2 ** 31)) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  between(low: number, high: number): number {
    return lerp(low, high, this.next());
  }

  chance(share: number): boolean {
    return this.next() < share;
  }

  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.next() * list.length)];
  }

  shuffled<T>(list: readonly T[]): T[] {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /** Picks a key. Keys with more weight come up more often. */
  weighted<K extends string>(weights: Record<K, number>): K {
    const keys = Object.keys(weights) as K[];
    let roll = this.next() * keys.reduce((sum, key) => sum + weights[key], 0);
    for (const key of keys) {
      roll -= weights[key];
      if (roll <= 0) return key;
    }
    return keys[keys.length - 1];
  }
}
