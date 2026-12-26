import { Level } from "../level/level.ts";
import { Navigation } from "../level/navigation.ts";
import { distance, lerp, normalized, Random, scale, sub, type Vec3, vec } from "../math.ts";
import type { Mode } from "../modes/mode.ts";
import type { HeroProfile } from "../progress/hero_profile.ts";
import type { GearItem } from "../progress/gear_item.ts";
import { type Bonuses, CUBES, type WeaponInfo } from "../tables.ts";
import { type Controller, PlayerController } from "./controllers.ts";
import type { MatchEvent } from "./events.ts";
import { Fighter } from "./fighter.ts";
import { type FighterData, heroData } from "./fighter_data.ts";
import { Crate, LootDrop, nearest, PowerCube, Projectile, Storm, type Target } from "./things.ts";

export const TICK = 1 / 60;
export const PLAYER_COLOR = "#45d98a";

/** One person in a match, with their hero, their body and what they earned so far. */
export class Seat {
  fighter?: Fighter;
  xp = 0;
  scrap = 0;
  items: GearItem[] = [];
  finished = false;

  constructor(readonly id: string, readonly hero: HeroProfile, readonly controller: Controller = new PlayerController()) {}
}

/** One running area: a level, a mode with its rules, and everything alive in it. Runs the same on server and client. */
export class Match {
  readonly level: Level;
  readonly navigation: Navigation;
  readonly fighters = new Map<number, Fighter>();
  readonly projectiles = new Map<number, Projectile>();
  readonly cubes = new Map<number, PowerCube>();
  readonly crates = new Map<number, Crate>();
  readonly loot = new Map<number, LootDrop>();
  readonly seats = new Map<string, Seat>();
  storm?: Storm;
  /** Match twists change these. */
  gravity = 1;
  cubesPerCrate = 1;
  sharedBonuses: Bonuses = {};
  time = 0;
  private events: MatchEvent[] = [];
  private timers: { at: number; run: () => void }[] = [];
  private lastId = 0;

  constructor(readonly mode: Mode, readonly random = new Random()) {
    this.level = new Level(mode.map);
    this.navigation = Navigation.of(this.level);
    for (const piece of mode.map.pieces) if (piece.type === "crate") this.addCrate(vec(piece.x, piece.y, piece.z));
  }

  start(seats: Seat[]): void {
    for (const seat of seats) this.seats.set(seat.id, seat);
    this.mode.begin(this);
  }

  /** Someone comes in while the area is already running. */
  join(seat: Seat): void {
    this.seats.set(seat.id, seat);
    this.mode.join(this, seat);
  }

  /** Someone goes away. */
  leave(seat: Seat): void {
    this.mode.leave(this, seat);
  }

  step(seconds = TICK): void {
    this.time += seconds;
    const due = this.timers.filter((timer) => timer.at <= this.time);
    this.timers = this.timers.filter((timer) => timer.at > this.time);
    for (const timer of due) timer.run();
    for (const fighter of this.fighters.values()) fighter.step(seconds);
    this.keepApart();
    for (const arrow of this.projectiles.values()) {
      arrow.step(this, seconds);
      if (arrow.done) this.projectiles.delete(arrow.id);
    }
    this.pickUp();
    this.storm?.step(this, seconds);
    this.mode.step(this, seconds);
  }

  /** Runs something later, in match time. */
  after(seconds: number, run: () => void): void {
    this.timers.push({ at: this.time + seconds, run });
  }

  emit(event: MatchEvent): void {
    this.events.push(event);
  }

  /** Everything that happened since the last call. */
  takeEvents(): MatchEvent[] {
    const taken = this.events;
    this.events = [];
    return taken;
  }

  announce(text: string, color: string, to?: string): void {
    this.emit({ type: "announce", text, color, to });
  }

  // --- Coming and going ---

  spawn(data: FighterData, team: number, at: Vec3, color: string, controller: Controller, owner?: string): Fighter {
    const fighter = new Fighter(this, ++this.lastId, data, team, color, controller, owner);
    fighter.body.place = vec(at.x, Math.max(at.y, this.level.groundAt(at.x, at.z, at.y + 1)), at.z);
    fighter.body.yaw = Math.atan2(-at.x, -at.z || 0.001);
    this.fighters.set(fighter.id, fighter);
    return fighter;
  }

  spawnSeat(seat: Seat, team: number, at: Vec3): Fighter {
    seat.fighter = this.spawn(heroData(seat.hero), team, at, PLAYER_COLOR, seat.controller, seat.id);
    return seat.fighter;
  }

  remove(fighter: Fighter): void {
    this.fighters.delete(fighter.id);
  }

  fighterDied(victim: Fighter, killer?: Fighter): void {
    if (killer) killer.kills += 1;
    this.emit({ type: "died", id: victim.id, by: killer?.id });
    this.mode.fighterDied(this, victim, killer);
  }

  addCrate(at: Vec3): void {
    const crate = new Crate(this, ++this.lastId, vec(at.x, Math.max(at.y, this.level.landAt(at.x, at.z)), at.z));
    this.crates.set(crate.id, crate);
    this.level.add(crate.solid);
  }

  crateBroken(crate: Crate): void {
    this.crates.delete(crate.id);
    this.level.remove(crate.solid);
    for (let i = 0; i < this.cubesPerCrate; i++) this.dropCube(vec(crate.place.x + (i ? Math.cos(i * 3) : 0), crate.place.y, crate.place.z + (i ? Math.sin(i * 3) : 0)));
  }

  randomCube(): string {
    return this.random.weighted(Object.fromEntries(Object.entries(CUBES).map(([kind, info]) => [kind, info.weight])));
  }

  dropCube(at: Vec3, kind = this.randomCube()): void {
    const cube = new PowerCube(++this.lastId, kind, this.settle(at));
    this.cubes.set(cube.id, cube);
  }

  dropLoot(at: Vec3, item: GearItem, owner: string): void {
    const loot = new LootDrop(++this.lastId, item, this.settle(at), owner);
    this.loot.set(loot.id, loot);
  }

  private settle(at: Vec3): Vec3 {
    const ground = this.level.groundAt(at.x, at.z, at.y + 1);
    return vec(at.x, ground > this.level.spec.fallHeight ? ground : at.y, at.z);
  }

  private pickUp(): void {
    for (const cube of this.cubes.values()) {
      const taker = [...this.fighters.values()].find((f) => f.alive && !f.data.model && distance(f.place, cube.place) < PowerCube.REACH);
      if (!taker) continue;
      this.cubes.delete(cube.id);
      taker.collectCube(cube.kind);
      this.emit({ type: "cube", at: cube.place, kind: cube.kind, id: taker.id });
    }
    for (const loot of this.loot.values()) {
      const seat = this.seats.get(loot.owner);
      if (!seat?.fighter?.alive || distance(seat.fighter.place, loot.place) >= LootDrop.REACH) continue;
      this.loot.delete(loot.id);
      this.mode.giveItem(this, seat, loot.item);
    }
  }

  /** Living fighters can't stand inside each other. */
  private keepApart(): void {
    const living = this.living();
    for (let i = 0; i < living.length; i++) {
      for (let j = i + 1; j < living.length; j++) {
        const a = living[i], b = living[j], dx = b.place.x - a.place.x, dz = b.place.z - a.place.z;
        const wanted = 0.45 * (a.data.scale + b.data.scale), far = Math.hypot(dx, dz);
        if (far >= wanted || Math.abs(a.place.y - b.place.y) > 1.8 || a.body.dodging || b.body.dodging) continue;
        const share = b.data.scale > a.data.scale ? 0.9 : a.data.scale > b.data.scale ? 0.1 : 0.5;
        const x = far > 0.01 ? dx / far : 1, z = far > 0.01 ? dz / far : 0, gap = wanted - far;
        this.nudge(a, -x * gap * share, -z * gap * share);
        this.nudge(b, x * gap * (1 - share), z * gap * (1 - share));
      }
    }
  }

  private nudge(fighter: Fighter, x: number, z: number): void {
    const { place } = fighter.body;
    const spot = this.level.slide(place, place.x + x, place.z + z, 0.5 * fighter.data.scale, 2.1 * fighter.data.scale);
    place.x = spot.x;
    place.z = spot.z;
  }

  // --- Fighting ---

  shoot(by: Fighter, info: WeaponInfo, from: Vec3, direction: Vec3): void {
    const arrow = new Projectile(++this.lastId, by, info, from, direction);
    this.projectiles.set(arrow.id, arrow);
    this.emit({ type: "sound", name: info.splashRadius ? "cast" : "shoot", at: from });
  }

  living(team?: number): Fighter[] {
    return [...this.fighters.values()].filter((fighter) => fighter.alive && (team === undefined || fighter.team === team));
  }

  targetsNear(center: Vec3, radius: number, except?: Fighter): Target[] {
    const people = this.living().filter((f) => f !== except && distance(f.chest, center) < radius + 0.5 * f.data.scale);
    return [...people, ...[...this.crates.values()].filter((crate) => distance(crate.chest, center) < radius + 0.7)];
  }

  /** What an arrow meets first between two places. */
  firstHit(from: Vec3, to: Vec3, except: Fighter): { point: Vec3; target?: Target } | undefined {
    const wall = this.level.trace(from, to);
    let share = wall?.share ?? 2, target: Target | undefined = wall && [...this.crates.values()].find((crate) => crate.solid === wall.solid);
    for (const fighter of this.living()) {
      if (fighter === except) continue;
      const at = throughBody(from, to, fighter);
      if (at !== undefined && at < share) {
        share = at;
        target = fighter;
      }
    }
    return share > 1 ? undefined : { point: vec(lerp(from.x, to.x, share), lerp(from.y, to.y, share), lerp(from.z, to.z, share)), target };
  }

  /** Hurts everything in a ball, less towards the edge. */
  explode(center: Vec3, radius: number, damage: number, by: Fighter, push: number, kind: "blast" | "slam" | "beam"): void {
    this.emit({ type: "explosion", at: { ...center }, radius, kind });
    for (const target of this.targetsNear(center, radius, by)) {
      const away = sub(target.place, center), far = Math.hypot(away.x, away.z);
      const way = scale(normalized(vec(away.x, 0, away.z)), push);
      target.takeHit({ damage: damage * lerp(1, 0.55, Math.min(far / radius, 1)), at: target.chest, push: vec(way.x, push * 0.5, way.z), by });
    }
  }

  nearestEnemy(of: Fighter, within: number): Fighter | undefined {
    return nearest(this.living().filter((other) => other !== of && this.mode.canHurt(of, other)), of.place, within);
  }

  get safeRadius(): number { return this.storm?.radius ?? 1000; }
}

/** Where a line passes through a standing body, as a share of its length. */
function throughBody(from: Vec3, to: Vec3, fighter: Fighter): number | undefined {
  const { place, data } = fighter, radius = 0.55 * data.scale;
  const dx = to.x - from.x, dz = to.z - from.z, fx = from.x - place.x, fz = from.z - place.z, long = dx * dx + dz * dz;
  const share = long > 0 ? Math.min(Math.max(-(fx * dx + fz * dz) / long, 0), 1) : 0;
  if (Math.hypot(fx + dx * share, fz + dz * share) > radius) return undefined;
  const y = lerp(from.y, to.y, share);
  return y > place.y - 0.1 && y < place.y + 2.2 * data.scale ? share : undefined;
}
