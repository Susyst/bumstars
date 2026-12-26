import { Level } from "../level/level.ts";
import type { GroundShape, MapSpec, Mood, Piece, PoolSpec } from "../level/map_spec.ts";
import { Random, turned, vec } from "../math.ts";

/** Trunks and walls of props: [x, y, z] is a box, [radius, height] a pillar. Props that aren't listed can be walked through. */
const SHAPES: Record<string, [number, number, number] | [number, number]> = {
  oak: [0.5, 3.4], blossom_tree: [0.5, 3.4], autumn_tree: [0.5, 3.4], pine: [0.45, 4.6], snow_pine: [0.45, 4.6], charred_tree: [0.45, 3.4], palm: [0.4, 4],
  rocks: [1.6, 1.7], snow_rocks: [1.6, 1.7], lava_rocks: [1.6, 1.7], basalt_columns: [1.55, 3.6], crystals: [0.95, 2.6],
  ruin_pillar: [0.65, 5.6], broken_pillar: [0.65, 2.9], stone_lantern: [0.42, 2.3], container: [5.2, 2.6, 2.4], barrier: [3, 1.3, 0.8], planter: [3.4, 1.3, 1.1],
  planter_tree: [2.4, 1.2, 2.4], bench: [2.2, 1, 0.7], food_stall: [4, 2.8, 2.2], vending_machine: [1.4, 2.4, 1], hover_car_red: [1.9, 1.6, 4.4],
  hover_car_blue: [1.9, 1.6, 4.4], hover_car_yellow: [1.9, 1.6, 4.4], wrecked_car: [2.2, 1.5, 4.4], lamp: [0.22, 5], hydrant: [0.28, 0.9], water_tank: [1.4, 3],
};

export const DAY: Mood = { zenith: "#2f7de0", horizon: "#bfe8ff", fog: "#bfe2fb", fogNear: 70, fogFar: 420, sun: "#fff2d8", sunPower: 1, shade: "#8b86d8", sunAngle: [48, 32] };

type Side = "north" | "south" | "east" | "west";
const WAYS: Record<Side, { x: number; z: number }> = { north: { x: 0, z: -1 }, south: { x: 0, z: 1 }, east: { x: 1, z: 0 }, west: { x: -1, z: 0 } };

/** Helps to lay out a map in code. The result is plain data. */
export class MapBuilder {
  readonly spec: MapSpec;
  readonly random: Random;
  private level?: Level;

  constructor(id: string, title: string, radius: number, seed: number, mood: Partial<Mood> = {}, fallHeight = -25) {
    this.spec = { id, title, radius, seed, fallHeight, mood: { ...DAY, ...mood }, pools: [], pieces: [], points: {} };
    this.random = new Random(seed);
  }

  /** Lays the land. Call this before placing things on it. */
  land(paint: string, cliff: string, bumps: number, hills: number, shapes: GroundShape[], path?: string): this {
    this.spec.ground = { paint, cliff, bumps, hills, shapes, path };
    this.level = new Level({ ...this.spec, pieces: [] });
    return this;
  }

  pool(kind: PoolSpec["kind"], x: number, z: number, radius: number, level: number, to?: { x: number; z: number }): this {
    this.spec.pools.push({ kind, x, z, radius, level, to, damage: kind === "lava" ? 14 : 0, slow: kind === "lava" ? 0.7 : 0.62 });
    return this;
  }

  add(...pieces: Piece[]): this {
    this.spec.pieces.push(...pieces);
    return this;
  }

  height(x: number, z: number): number {
    const land = this.level?.landAt(x, z) ?? 0;
    return Number.isFinite(land) ? land : 0;
  }

  prop(model: string, x: number, z: number, yaw = 0, options: { y?: number; size?: number; scenery?: boolean } = {}): this {
    const size = options.size ?? 1, shape = options.scenery ? undefined : SHAPES[model];
    const solid = !shape ? {} : shape.length === 3 ? { box: shape.map((s) => s * size) as [number, number, number] } : { round: shape.map((s) => s * size) as [number, number] };
    return this.add({ type: "prop", model, x, y: options.y ?? this.height(x, z), z, yaw, size, scenery: options.scenery, ...solid });
  }

  crate(x: number, z: number, y = this.height(x, z)): this {
    return this.add({ type: "crate", x, y, z });
  }

  point(group: string, x: number, z: number, y = this.height(x, z)): this {
    (this.spec.points[group] ??= []).push(vec(x, y + 0.2, z));
    return this;
  }

  deck(x: number, z: number, y: number, size: [number, number] | number, height: number, look: { paint?: string; side?: string; trim?: string; yaw?: number; tile?: number } = {}): this {
    return this.add({ type: "deck", x, y, z, height, ...(typeof size === "number" ? { radius: size } : { size }), ...look });
  }

  /** Stairs up to the edge of a square deck. shift moves them along that edge. */
  stairsTo(deck: { x: number; z: number; y: number; size: [number, number] }, side: Side, options: { width?: number; shift?: number; from?: number; paint?: string; trim?: string } = {}): this {
    const way = WAYS[side], from = options.from ?? 0, height = deck.y - from, length = height * 1.55, shift = options.shift ?? 0;
    const half = (way.x !== 0 ? deck.size[0] : deck.size[1]) / 2;
    return this.add({
      type: "stairs", x: deck.x + way.x * (half + length) + Math.abs(way.z) * shift, z: deck.z + way.z * (half + length) + Math.abs(way.x) * shift, y: from,
      yaw: (Math.atan2(way.x, way.z) * 180) / Math.PI, width: options.width ?? 5, height, length, paint: options.paint, trim: options.trim,
    });
  }

  rail(points: [number, number][], y: number, paint?: string, height?: number): this {
    for (let i = 1; i < points.length; i++) this.add({ type: "rail", from: points[i - 1], to: points[i], y, paint, height });
    return this;
  }

  /** Runs something for evenly spread places on a circle. yaw makes things face the middle. */
  ring(count: number, radius: number, start: number, place: (x: number, z: number, yaw: number, index: number) => void, arc = 360): this {
    for (let i = 0; i < count; i++) {
      const angle = ((start + (arc * i) / count) * Math.PI) / 180;
      const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
      place(x, z, (Math.atan2(-x, -z) * 180) / Math.PI, i);
    }
    return this;
  }

  /** Spreads props over the land, away from paths, water, steep places and other things. */
  scatter(models: string[], count: number, from: number, to: number, gap: number, size: [number, number] = [0.85, 1.25], scenery = false): this {
    const level = new Level(this.spec);
    const taken = [...Object.values(this.spec.points).flat(), ...this.spec.pieces.filter((piece) => "x" in piece && (piece.type === "crate" || piece.type === "prop"))] as { x: number; z: number }[];
    for (let tries = 0, placed = 0; placed < count && tries < count * 14; tries++) {
      const angle = this.random.between(0, Math.PI * 2), away = Math.sqrt(this.random.between(from * from, to * to));
      const x = Math.cos(angle) * away, z = Math.sin(angle) * away, y = level.landAt(x, z);
      const steep = Math.max(Math.abs(level.landAt(x + 1, z) - y), Math.abs(level.landAt(x, z + 1) - y));
      if (steep > 0.75 || level.surfaceAt(x, z) > y + 0.05 || (level.terrain?.pathAt(x, z) ?? 0) > 0.25 || taken.some((other) => Math.hypot(other.x - x, other.z - z) < gap)) continue;
      if (this.spec.pools.some((pool) => y < pool.level + 0.15) || this.nearDeck(x, z, 1.6)) continue;
      this.prop(this.random.pick(models), x, z, this.random.between(0, 360), { y: y - 0.05, size: this.random.between(...size), scenery });
      taken.push({ x, z });
      placed++;
    }
    return this;
  }

  private nearDeck(x: number, z: number, gap: number): boolean {
    return this.spec.pieces.some((piece) => {
      if (piece.type === "deck" || piece.type === "building") {
        if (piece.type === "deck" && piece.radius) return Math.hypot(piece.x - x, piece.z - z) < piece.radius + gap;
        const size = piece.type === "deck" ? piece.size! : [piece.size[0], piece.size[2]];
        const at = turned(x - piece.x, z - piece.z, (-(piece.yaw ?? 0) * Math.PI) / 180);
        return Math.abs(at.x) < size[0] / 2 + gap && Math.abs(at.z) < size[1] / 2 + gap;
      }
      return piece.type === "stairs" && Math.hypot(piece.x - x, piece.z - z) < piece.length + piece.width / 2 + gap;
    });
  }

  /** A row of city blocks around the map, with a skyline behind them. */
  city(radius: number, count: number, start = 0, base = -0.5): this {
    const paints = ["white", "sky", "concrete_warm", "white", "light_grey"], trims = ["orange", "teal", "pink", "blue", "red"], windows = ["bands", "windows", "glass"];
    const signs = ["TURBO GYM", "NOODLE BAR", "ARCADE", "BOLT BURGER", "ROBO REPAIR", "HOVER RIDES", "CUBE CLUB", "SLAM FM"], signPaints = ["pink", "red", "purple", "orange", "teal", "blue"];
    this.ring(count, radius, start, (x, z, yaw, i) => this.add({
      type: "building", x, y: base, z, yaw, size: [this.random.between(16, 24), this.random.between(22, 48), 14], paint: paints[i % paints.length], trim: trims[i % trims.length], windows: windows[i % windows.length],
      ...(i % 2 === 0 ? { sign: signs[(i / 2) % signs.length], signPaint: signPaints[(i / 2) % signPaints.length] } : {}),
    }));
    return this;
  }

  skyline(near: number, far: number, count: number, low: number, high: number, base = 0): this {
    return this.add({ type: "skyline", near, far, count, low, high, base });
  }

  build(): MapSpec {
    return this.spec;
  }
}
