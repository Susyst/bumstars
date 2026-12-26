import type { Vec3 } from "../math.ts";

/**
 * A map as plain data, so that it can be stored as JSON, checked, and one day made by players.
 * Places are in metres. y is up. A yaw is in degrees, and yaw 0 looks along +z.
 */
export interface MapSpec {
  id: string;
  title: string;
  /** How far from the middle people can walk. */
  radius: number;
  seed: number;
  ground?: GroundSpec;
  /** Below this height a fall is deadly. */
  fallHeight: number;
  mood: Mood;
  pools: PoolSpec[];
  pieces: Piece[];
  points: Record<string, Vec3[]>;
}

/** The land: soft noise, changed by shapes one after the other. */
export interface GroundSpec {
  paint: string; cliff: string; path?: string;
  /** Height of small bumps where people walk, and of the hills outside. */
  bumps: number; hills: number;
  shapes: GroundShape[];
}

/** Brings the land to a height inside radius, and lets it fade over blend metres. With "to" it is a long ridge, valley or ramp. */
export interface GroundShape { x: number; z: number; radius: number; blend: number; height: number; to?: { x: number; z: number; height?: number }; path?: boolean }

export interface Mood { zenith: string; horizon: string; fog: string; fogNear: number; fogFar: number; sun: string; sunPower: number; shade: string; sunAngle: [number, number]; sparks?: string }

export interface PoolSpec { kind: "water" | "lava"; x: number; z: number; radius: number; level: number; to?: { x: number; z: number }; damage: number; slow: number }

export type Piece =
  | { type: "prop"; model: string; x: number; y: number; z: number; yaw?: number; size?: number; box?: [number, number, number]; round?: [number, number]; scenery?: boolean }
  | { type: "deck"; x: number; y: number; z: number; yaw?: number; size?: [number, number]; radius?: number; height: number; paint?: string; side?: string; trim?: string; tile?: number }
  | { type: "stairs"; x: number; y: number; z: number; yaw?: number; width: number; height: number; length: number; paint?: string; trim?: string }
  | { type: "rail"; from: [number, number]; to: [number, number]; y: number; height?: number; paint?: string }
  | { type: "stripe"; x: number; y: number; z: number; yaw?: number; size?: [number, number]; radius?: number; width?: number; paint: string }
  | { type: "building"; x: number; y: number; z: number; yaw?: number; size: [number, number, number]; paint: string; trim: string; windows: string; sign?: string; signPaint?: string }
  | { type: "sign"; text: string; x: number; y: number; z: number; yaw?: number; size: [number, number]; paint: string }
  | { type: "gate"; to: string; title: string; paint: string; x: number; y: number; z: number; yaw?: number }
  | { type: "station"; tab: "gear" | "skills" | "look"; model: string; prompt: string; x: number; y: number; z: number; yaw?: number }
  | { type: "crate"; x: number; y: number; z: number }
  | { type: "stadium"; radius: number }
  | { type: "skyline"; near: number; far: number; count: number; low: number; high: number; base: number };
