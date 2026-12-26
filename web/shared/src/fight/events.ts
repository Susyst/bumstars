import type { Vec3 } from "../math.ts";
import type { SavedItem } from "../progress/gear_item.ts";

/** Things that happen in a match and that players should see or hear. "to" means that only one player gets it. */
export type MatchEvent =
  | { type: "hurt"; id: number; amount: number; at: Vec3; by?: number; crit?: boolean }
  | { type: "attack"; id: number; animation: string; seconds: number; windup: number }
  | { type: "action"; id: number; animation: string; seconds: number }
  | { type: "spin"; id: number; turns: number; seconds: number }
  | { type: "strike"; at: Vec3; yaw: number; reach: number; landed: boolean; color: string }
  | { type: "died"; id: number; by?: number }
  | { type: "explosion"; at: Vec3; radius: number; kind: "blast" | "slam" | "beam" }
  | { type: "arrowHit"; at: Vec3; soft: boolean }
  | { type: "warning"; at: Vec3; radius: number; seconds: number; color: string }
  | { type: "cube"; at: Vec3; kind: string; id: number }
  | { type: "crate"; at: Vec3; broken: boolean }
  | { type: "dust"; at: Vec3; size: number }
  | { type: "sound"; name: string; at?: Vec3; to?: string }
  | { type: "words"; at: Vec3; text: string; color: string }
  | { type: "announce"; text: string; color: string; to?: string }
  | { type: "earned"; xp: number; scrap: number; to: string }
  | { type: "levelUp"; level: number; to: string }
  | { type: "found"; item: SavedItem; to: string }
  | { type: "finished"; won: boolean; headline: string; detail: string; xp: number; scrap: number; items: SavedItem[]; to: string };
