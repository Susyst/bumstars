import { type Vec3, vec } from "../math.ts";

/** What a fighter is told to do in one step, by a player, a bot or the network. Fighters act on nothing else. */
export interface Command { moveX: number; moveZ: number; aim: Vec3; attack: boolean; super: boolean; dodge: boolean; jump: boolean }

export const idle = (): Command => ({ moveX: 0, moveZ: 0, aim: vec(), attack: false, super: false, dodge: false, jump: false });
