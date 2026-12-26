import type { Traits } from "../fight/body.ts";
import type { MatchEvent } from "../fight/events.ts";
import type { Vec3 } from "../math.ts";
import type { SavedHero } from "../progress/hero_profile.ts";
import type { MotionCode } from "./world_code.ts";
import type { FighterCard, WorldState } from "./world_state.ts";

export const PORT = 2567;
export const ROOM = "area";
/** The server sends the world after this many steps, so 20 times a second. */
export const STEPS_PER_UPDATE = 3;

/** The exact state of your own body, from which your browser guesses ahead. */
export interface BodyState {
  place: Vec3; velocity: Vec3; push: Vec3; yaw: number; onFloor: boolean; dodgeLeft: number; dodgeWait: number; dodgeYaw: number; airJumps: number; boost: number; boostLeft: number;
}

/** The parts of a world that rarely change. */
export type ThingsState = Pick<WorldState, "cubes" | "crates" | "loot">;

/** One message about the running match. Things and cards only come along when they are new. */
export interface WorldUpdate {
  motion: MotionCode;
  rest: Omit<WorldState, "fighters" | "arrows" | "cubes" | "crates" | "loot">;
  things?: ThingsState; cards?: FighterCard[]; events?: MatchEvent[];
  /** The last of your commands that is part of this. */
  sequence: number;
  body?: BodyState; traits?: Traits;
}

/** What rooms and browsers say to each other, by name. */
export interface FromServer { world: WorldUpdate; hero: SavedHero; waiting: { seconds: number; players: number } }
export interface JoinOptions { place: string; hero: string }
