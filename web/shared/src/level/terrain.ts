/// <reference path="../fastnoise.d.ts" />
import FastNoiseLite from "fastnoise-lite";
import { clamp, lerp, smoothstep } from "../math.ts";
import type { GroundShape, GroundSpec } from "./map_spec.ts";

/** The land as a grid of heights. The same everywhere, so that server and client always agree. */
export class Terrain {
  readonly spacing = 1;
  readonly cells: number;
  readonly half: number;
  readonly heights: Float32Array;
  /** 0 to 1: where paths and beaches are painted. */
  readonly paths: Float32Array;

  constructor(readonly spec: GroundSpec, readonly radius: number, seed: number) {
    this.half = Math.ceil(radius + 60);
    this.cells = this.half * 2 + 1;
    this.heights = new Float32Array(this.cells * this.cells);
    this.paths = new Float32Array(this.cells * this.cells);
    this.addNoise(seed);
    for (const shape of spec.shapes) this.addShape(shape);
  }

  heightAt(x: number, z: number): number {
    return this.sample(this.heights, x, z);
  }

  pathAt(x: number, z: number): number {
    return this.sample(this.paths, x, z);
  }

  private sample(grid: Float32Array, x: number, z: number): number {
    const gx = clamp(x + this.half, 0, this.cells - 1.001), gz = clamp(z + this.half, 0, this.cells - 1.001);
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz, row = iz * this.cells + ix;
    // Split into the same two triangles as the picture, so that feet touch what is drawn.
    const a = grid[row], b = grid[row + 1], c = grid[row + this.cells], d = grid[row + this.cells + 1];
    return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }

  private addNoise(seed: number): void {
    const noise = new FastNoiseLite(seed);
    noise.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2);
    noise.SetFractalType(FastNoiseLite.FractalType.FBm);
    noise.SetFractalOctaves(3);
    noise.SetFrequency(0.022);
    for (let row = 0; row < this.cells; row++) {
      for (let column = 0; column < this.cells; column++) {
        const x = column - this.half, z = row - this.half;
        const outside = smoothstep(this.radius - 4, this.radius + 35, Math.hypot(x, z));
        const wave = noise.GetNoise(x, z);
        this.heights[row * this.cells + column] = wave * this.spec.bumps + outside * this.spec.hills * (0.55 + 0.7 * wave);
      }
    }
  }

  private addShape(shape: GroundShape): void {
    const end = shape.to ?? shape;
    const reach = shape.radius + shape.blend;
    const low = (a: number, b: number) => clamp(Math.floor(Math.min(a, b) - reach) + this.half, 0, this.cells - 1);
    const high = (a: number, b: number) => clamp(Math.ceil(Math.max(a, b) + reach) + this.half, 0, this.cells - 1);
    const dx = end.x - shape.x, dz = end.z - shape.z, long = dx * dx + dz * dz;
    const lastHeight = shape.to?.height ?? shape.height;
    for (let row = low(shape.z, end.z); row <= high(shape.z, end.z); row++) {
      for (let column = low(shape.x, end.x); column <= high(shape.x, end.x); column++) {
        const x = column - this.half, z = row - this.half;
        const along = long > 0 ? clamp(((x - shape.x) * dx + (z - shape.z) * dz) / long, 0, 1) : 0;
        const away = Math.hypot(x - shape.x - dx * along, z - shape.z - dz * along);
        const weight = 1 - smoothstep(shape.radius, reach, away);
        if (weight <= 0) continue;
        const cell = row * this.cells + column;
        this.heights[cell] = lerp(this.heights[cell], lerp(shape.height, lastHeight, along), weight);
        this.paths[cell] = shape.path ? Math.max(this.paths[cell], weight) : this.paths[cell] * (1 - weight);
      }
    }
  }
}
