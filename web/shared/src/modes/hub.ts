import { RobotController } from "../fight/controllers.ts";
import type { Fighter } from "../fight/fighter.ts";
import { robotData } from "../fight/fighter_data.ts";
import type { Match, Seat } from "../fight/match.ts";
import type { MapSpec } from "../level/map_spec.ts";
import { distance, flatDistance, type Vec3, vec } from "../math.ts";
import { Mode, ROBOTS_TEAM } from "./mode.ts";

const YARD_ROBOTS = 6;
export const YARD_RADIUS = 17;
const RESPAWN_SECONDS = 2.5;
const ITEM_CHANCE = 0.07;
const ARCHER_CHANCE = 0.25;
const STATION_REACH = 3.6;

/** The city: walk up the stairs to pick a fight, use the workshop, or level up in the training yard. */
export class Hub extends Mode {
  readonly title = "Nexus City";

  constructor(readonly map: MapSpec) {
    super();
  }

  private get yard(): Vec3 { return this.map.points.yard[0]; }

  begin(match: Match): void {
    for (const seat of match.seats.values()) this.enter(match, seat);
    for (let i = 0; i < YARD_ROBOTS; i++) this.spawnRobot(match);
  }

  enter(match: Match, seat: Seat): void {
    match.spawnSeat(seat, 0, match.random.pick(this.map.points.spawn));
  }

  override join(match: Match, seat: Seat): void { this.enter(match, seat); }

  override leave(match: Match, seat: Seat): void {
    if (seat.fighter) match.remove(seat.fighter);
    match.seats.delete(seat.id);
  }

  /** Puts a player back in the same spot, with the gear, skills and looks they have now. */
  refresh(match: Match, seat: Seat): void {
    const before = seat.fighter!, { yaw } = before.body;
    match.remove(before);
    match.spawnSeat(seat, 0, before.place).body.yaw = yaw;
  }

  objective(_match: Match, seat: Seat): string {
    return seat.fighter && this.inYard(seat.fighter) ? "Training yard: smash robots for XP and gear" : "Take the stairs to a fight, or train in the yard";
  }

  /** People are only in danger inside the yard. */
  override canHurt(attacker: Fighter, victim: Fighter): boolean {
    return attacker.team !== victim.team && this.inYard(attacker) && this.inYard(victim);
  }

  override rallyPoint(): Vec3 { return this.yard; }

  private inYard(fighter: Fighter): boolean {
    return flatDistance(fighter.place, this.yard) < YARD_RADIUS;
  }

  private spawnRobot(match: Match): void {
    const at = match.random.pick(this.map.points.robots), spread = () => match.random.between(-1, 1);
    const levels = [...match.seats.values()].map((seat) => seat.hero.level);
    match.emit({ type: "dust", at, size: 1 });
    match.spawn(robotData(match.random.chance(ARCHER_CHANCE) ? "archer" : "scrapper", levels.length > 0 ? Math.min(...levels) : 1), ROBOTS_TEAM, vec(at.x + spread(), at.y, at.z + spread()), "#e0563f", new RobotController());
  }

  fighterDied(match: Match, victim: Fighter, killer?: Fighter): void {
    if (victim.owner) {
      const seat = match.seats.get(victim.owner)!;
      match.announce("PATCHED UP", "#45d98a", seat.id);
      match.after(RESPAWN_SECONDS, () => {
        match.remove(victim);
        if (match.seats.has(seat.id)) this.enter(match, seat);
      });
      return;
    }
    const seat = killer?.owner ? match.seats.get(killer.owner) : undefined;
    if (seat) {
      this.earn(match, seat, victim.data.xp, 1);
      if (match.random.chance(ITEM_CHANCE)) match.dropLoot(victim.place, seat.hero.rollItem(match.random), seat.id);
    }
    match.after(RESPAWN_SECONDS, () => {
      match.remove(victim);
      this.spawnRobot(match);
    });
  }

  // --- Things to use ---

  /** The gate whose light someone is standing in. */
  gateAt(place: Vec3): string | undefined {
    for (const piece of this.map.pieces) {
      if (piece.type !== "gate" || Math.abs(place.y - piece.y) > 3) continue;
      const yaw = ((piece.yaw ?? 0) * Math.PI) / 180, dx = place.x - piece.x, dz = place.z - piece.z;
      const side = dx * Math.cos(yaw) - dz * Math.sin(yaw), deep = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      if (Math.abs(side) < 2.7 && Math.abs(deep) < 1) return piece.to;
    }
    return undefined;
  }

  stationAt(place: Vec3): { tab: "gear" | "skills" | "look"; prompt: string } | undefined {
    return this.map.pieces.find((piece) => piece.type === "station" && distance(place, vec(piece.x, piece.y, piece.z)) < STATION_REACH) as never;
  }
}
