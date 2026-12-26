import type { Fighter } from "../fight/fighter.ts";
import type { Match, Seat } from "../fight/match.ts";
import { lerp, type Vec3, vec } from "../math.ts";
import { Hub } from "../modes/hub.ts";
import type { SavedItem } from "../progress/gear_item.ts";
import type { Look } from "../progress/look.ts";

/** What never changes about a fighter. Sent once. */
export interface FighterCard { id: number; name: string; level: number; team: number; color: string; weapon: string; scale: number; look?: Look; model?: string; owner?: string }

/** What a fighter is doing right now. */
export interface FighterState {
  id: number; place: Vec3; yaw: number; speed: number; pitch: number; onFloor: boolean; dodging: boolean;
  health: number; maxHealth: number; cubes: Record<string, number>;
}

export interface ArrowState { id: number; model: string; place: Vec3; velocity: Vec3; color: string }
export interface CubeState { id: number; kind: string; place: Vec3 }
export interface CrateState { id: number; place: Vec3 }
export interface LootState { id: number; place: Vec3; item: SavedItem }

/** What only one player needs to know. */
export interface PlayerState {
  fighterId: number; superShare: number; dodgeShare: number; level: number; xp: number; xpNeeded: number;
  objective: string; gate?: string; station?: { tab: "gear" | "skills" | "look"; prompt: string };
}

/** Everything the client draws. Plain data, so it can come from a match in the browser or from the server. */
export interface WorldState {
  time: number; place: string; title: string; clock: string; stormRadius?: number; boss?: number; left: number; gravity: number;
  fighters: FighterState[]; arrows: ArrowState[]; cubes: CubeState[]; crates: CrateState[]; loot: LootState[]; me: PlayerState;
}

export function describeCard(fighter: Fighter): FighterCard {
  const { data } = fighter;
  return { id: fighter.id, name: data.name, level: data.level, team: fighter.team, color: fighter.color, weapon: data.weapon, scale: data.scale, look: data.look, model: data.model, owner: fighter.owner };
}

function describeFighter(fighter: Fighter): FighterState {
  const { body } = fighter;
  return {
    id: fighter.id, place: { ...body.place }, yaw: body.yaw, speed: Math.hypot(body.velocity.x, body.velocity.z), pitch: Math.asin(Math.min(Math.max(fighter.aim.y, -1), 1)),
    onFloor: body.onFloor, dodging: body.dodging, health: fighter.health, maxHealth: fighter.maxHealth, cubes: fighter.cubes,
  };
}

function describePlayer(match: Match, seat: Seat): PlayerState {
  const { fighter, hero } = seat, { mode } = match;
  const city = mode instanceof Hub && fighter?.alive ? mode : undefined;
  return {
    fighterId: fighter?.id ?? 0, superShare: (fighter?.super?.charge ?? 0) / 100, dodgeShare: fighter ? 1 - Math.max(fighter.body.dodgeWait, 0) * fighter.stats.factor("dodge") / 1.4 : 1,
    level: hero.level, xp: hero.xp, xpNeeded: hero.xpNeeded, objective: mode.objective(match, seat),
    gate: city?.gateAt(fighter!.place), station: city?.stationAt(fighter!.place),
  };
}

export function describeWorld(match: Match, seat: Seat, place: string): WorldState {
  return {
    time: match.time, place, title: match.mode.title, clock: match.mode.clock(match), stormRadius: match.storm?.radius, boss: match.mode.boss()?.id, left: match.living().length, gravity: match.gravity,
    fighters: [...match.fighters.values()].map(describeFighter),
    arrows: [...match.projectiles.values()].map((arrow) => ({ id: arrow.id, model: arrow.info.projectile!, place: { ...arrow.place }, velocity: { ...arrow.velocity }, color: arrow.shooter.color })),
    cubes: [...match.cubes.values()].map(({ id, kind, place: at }) => ({ id, kind, place: at })),
    crates: [...match.crates.values()].map(({ id, place: at }) => ({ id, place: at })),
    loot: [...match.loot.values()].filter((loot) => loot.owner === seat.id).map(({ id, place: at, item }) => ({ id, place: at, item: item.toJSON() })),
    me: describePlayer(match, seat),
  };
}

/** A moment between two states, so that motion is smooth at every frame rate. */
export function blendWorlds(from: WorldState, to: WorldState, share: number): WorldState {
  const fighters = new Map(from.fighters.map((fighter) => [fighter.id, fighter])), arrows = new Map(from.arrows.map((arrow) => [arrow.id, arrow]));
  return {
    ...to,
    fighters: to.fighters.map((fighter) => {
      const before = fighters.get(fighter.id);
      if (!before || isJump(before.place, fighter.place)) return fighter;
      const turn = Math.atan2(Math.sin(fighter.yaw - before.yaw), Math.cos(fighter.yaw - before.yaw));
      return { ...fighter, place: between(before.place, fighter.place, share), yaw: before.yaw + turn * share, speed: lerp(before.speed, fighter.speed, share), pitch: lerp(before.pitch, fighter.pitch, share) };
    }),
    arrows: to.arrows.map((arrow) => {
      const before = arrows.get(arrow.id);
      return before ? { ...arrow, place: between(before.place, arrow.place, share) } : arrow;
    }),
  };
}

const between = (a: Vec3, b: Vec3, share: number): Vec3 => vec(lerp(a.x, b.x, share), lerp(a.y, b.y, share), lerp(a.z, b.z, share));
const isJump = (a: Vec3, b: Vec3): boolean => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 6;
