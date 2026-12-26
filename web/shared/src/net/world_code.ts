import { CUBES } from "../tables.ts";
import { vec } from "../math.ts";
import type { ArrowState, FighterState, WorldState } from "./world_state.ts";

const CUBE_KINDS = Object.keys(CUBES);
const ARROW_PARTS = 9;

/** The parts of a world that change many times a second, as whole numbers. That makes them about eight times smaller. */
export interface MotionCode { fighters: number[]; arrows: (number | string)[] }

const fine = (value: number, steps = 100) => Math.round(value * steps);
const FIGHTER_PARTS = 10 + CUBE_KINDS.length;

export function encodeMotion({ fighters, arrows }: Pick<WorldState, "fighters" | "arrows">): MotionCode {
  return {
    fighters: fighters.flatMap(({ id, place, yaw, speed, pitch, onFloor, dodging, health, maxHealth, cubes }) => [
      id, fine(place.x), fine(place.y), fine(place.z), fine(Math.atan2(Math.sin(yaw), Math.cos(yaw)), 1000), fine(speed, 10), fine(pitch), (onFloor ? 1 : 0) + (dodging ? 2 : 0),
      // Someone with a sliver of health left is still alive.
      Math.ceil(health * 10), fine(maxHealth, 10), ...CUBE_KINDS.map((kind) => cubes[kind] ?? 0),
    ]),
    arrows: arrows.flatMap(({ id, model, place, velocity, color }) => [id, model, fine(place.x), fine(place.y), fine(place.z), fine(velocity.x), fine(velocity.y), fine(velocity.z), color]),
  };
}

export function decodeMotion(code: MotionCode): { fighters: FighterState[]; arrows: ArrowState[] } {
  return {
    fighters: chunks(code.fighters, FIGHTER_PARTS).map(([id, x, y, z, yaw, speed, pitch, flags, health, maxHealth, ...cubes]) => ({
      id, place: vec(x / 100, y / 100, z / 100), yaw: yaw / 1000, speed: speed / 10, pitch: pitch / 100, onFloor: (flags & 1) > 0, dodging: (flags & 2) > 0, health: health / 10, maxHealth: maxHealth / 10,
      cubes: Object.fromEntries(CUBE_KINDS.map((kind, i) => [kind, cubes[i]] as const).filter(([, count]) => count > 0)),
    })),
    arrows: chunks(code.arrows, ARROW_PARTS).map((parts) => {
      const [id, model, x, y, z, vx, vy, vz, color] = parts as [number, string, number, number, number, number, number, number, string];
      return { id, model, place: vec(x / 100, y / 100, z / 100), velocity: vec(vx / 100, vy / 100, vz / 100), color };
    }),
  };
}

function chunks<T>(list: T[], size: number): T[][] {
  return Array.from({ length: Math.floor(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
}
