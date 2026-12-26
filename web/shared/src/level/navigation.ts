import { init, NavMeshQuery } from "recast-navigation";
import { generateSoloNavMesh } from "recast-navigation/generators";
import { flatDistance, type Vec3, vec } from "../math.ts";
import { type Level, poolDistance } from "./level.ts";
import { Box, Pillar, Slope } from "./solids.ts";

const CELL_SIZE = 0.3;
const CELL_HEIGHT = 0.1;
/** Enough to search across the biggest forest. */
const MOST_NODES = 16384;
const REPATH_SECONDS = 0.5;

/** Must be awaited once before the first Navigation is made. */
export const loadNavigation = init;

/** Finds walking routes with Recast, the library that many big games use for this. */
export class Navigation {
  private static readonly made = new WeakMap<object, Navigation>();
  private readonly query?: NavMeshQuery;

  /** Paths of a map are worked out once, because that takes a while. Crates come later and aren't part of them. */
  static of(level: Level): Navigation {
    let navigation = this.made.get(level.spec);
    if (!navigation) this.made.set(level.spec, (navigation = new Navigation(level)));
    return navigation;
  }

  constructor(level: Level) {
    const triangles = new Triangles();
    triangles.addLand(level);
    for (const solid of level.solids) triangles.addSolid(solid);
    const result = generateSoloNavMesh(triangles.points, triangles.corners, {
      cs: CELL_SIZE, ch: CELL_HEIGHT, walkableSlopeAngle: 47, walkableHeight: Math.ceil(2.1 / CELL_HEIGHT),
      walkableClimb: Math.floor(0.5 / CELL_HEIGHT), walkableRadius: Math.ceil(0.6 / CELL_SIZE), maxVertsPerPoly: 6,
      minRegionArea: 20, mergeRegionArea: 40, maxEdgeLen: 30, maxSimplificationError: 1.1,
    });
    if (result.success) this.query = new NavMeshQuery(result.navMesh, { maxNodes: MOST_NODES });
    else console.warn("No paths for this map:", result.error);
  }

  path(from: Vec3, to: Vec3): Vec3[] {
    if (!this.query) return [to];
    const reach = { halfExtents: { x: 4, y: 5, z: 4 } };
    const { success, path } = this.query.computePath(from, to, { ...reach, maxPathPolys: 1024 });
    return success && path.length > 0 ? path.map((p) => vec(p.x, p.y, p.z)) : [to];
  }
}

/** Follows a route for one fighter. */
export class Walker {
  private path: Vec3[] = [];
  private next = 0;
  private repathIn = 0;
  private stuckFor = 0;
  private last = vec();

  constructor(private readonly navigation: Navigation) {}

  /** A flat direction of length 1 towards the goal, around whatever is in the way. */
  directionTo(goal: Vec3, here: Vec3, seconds: number): { x: number; z: number } {
    this.repathIn -= seconds;
    if (this.repathIn <= 0) {
      this.repathIn = REPATH_SECONDS;
      this.path = this.navigation.path(here, goal);
      this.next = 0;
    }
    while (this.next < this.path.length && flatDistance(this.path[this.next], here) < 0.8) this.next++;
    this.stuckFor = flatDistance(here, this.last) < seconds ? this.stuckFor + seconds : 0;
    this.last = { ...here };
    const to = this.path[this.next] ?? goal;
    const far = flatDistance(to, here) || 1;
    return { x: (to.x - here.x) / far, z: (to.z - here.z) / far };
  }

  get isStuck(): boolean { return this.stuckFor > 0.5; }
}

/** Collects the shape of a level the way Recast wants it. */
class Triangles {
  readonly points: number[] = [];
  readonly corners: number[] = [];

  /** Lava is left out, so that bots walk around it. */
  addLand(level: Level): void {
    const { terrain, spec } = level;
    if (!terrain) return;
    const deadly = spec.pools.filter((pool) => pool.damage > 0);
    const reach = Math.ceil(spec.radius);
    const step = 1;
    for (let x = -reach; x < reach; x += step) {
      for (let z = -reach; z < reach; z += step) {
        if (Math.hypot(x, z) > spec.radius) continue;
        if (deadly.some((pool) => poolDistance(pool, x, z) < pool.radius + 0.4 && terrain.heightAt(x, z) < pool.level + 0.15)) continue;
        this.quad([[x, z], [x, z + step], [x + step, z + step], [x + step, z]].map(([px, pz]) => [px, terrain.heightAt(px, pz), pz]));
      }
    }
  }

  addSolid(solid: Box | Pillar | Slope | object): void {
    if (solid instanceof Box) {
      const c = Math.cos(solid.yaw), s = Math.sin(solid.yaw);
      const rim = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([sx, sz]) => {
        const lx = sx * solid.halfX, lz = sz * solid.halfZ;
        return [solid.x + lx * c + lz * s, solid.z - lx * s + lz * c];
      });
      this.column(rim, rim.map(() => solid.high), solid.low);
    } else if (solid instanceof Pillar) {
      const sides = solid.radius > 2 ? 24 : 8;
      const rim = Array.from({ length: sides }, (_, i) => [solid.x + Math.sin((i / sides) * Math.PI * 2) * solid.radius, solid.z + Math.cos((i / sides) * Math.PI * 2) * solid.radius]);
      this.column(rim, rim.map(() => solid.high), solid.low);
    } else if (solid instanceof Slope) {
      const c = Math.cos(solid.yaw), s = Math.sin(solid.yaw);
      const rim = [[-1, -1], [-1, 0], [1, 0], [1, -1]].map(([sx, sz]) => {
        const lx = sx * solid.halfX, lz = sz * solid.long;
        return [solid.footX + lx * c + lz * s, solid.footZ - lx * s + lz * c];
      });
      this.column(rim, [solid.high, solid.low, solid.low, solid.high], solid.low - 0.3);
    }
  }

  /** A shape with a lid and walls. */
  private column(rim: number[][], tops: number[], low: number): void {
    const lid = rim.map(([x, z], i) => this.point(x, tops[i], z));
    for (let i = 1; i < rim.length - 1; i++) this.corners.push(lid[0], lid[i], lid[i + 1]);
    rim.forEach(([x, z], i) => {
      const j = (i + 1) % rim.length;
      this.quad([[x, tops[i], z], [x, low, z], [rim[j][0], low, rim[j][1]], [rim[j][0], tops[j], rim[j][1]]]);
    });
  }

  private quad(corners: number[][]): void {
    const [a, b, c, d] = corners.map(([x, y, z]) => this.point(x, y, z));
    this.corners.push(a, b, c, a, c, d);
  }

  private point(x: number, y: number, z: number): number {
    this.points.push(x, y, z);
    return this.points.length / 3 - 1;
  }
}
