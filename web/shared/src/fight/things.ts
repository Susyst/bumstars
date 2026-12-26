import { Box } from "../level/solids.ts";
import { add, distance, normalized, scale, type Vec3, vec } from "../math.ts";
import type { GearItem } from "../progress/gear_item.ts";
import type { WeaponInfo } from "../tables.ts";
import type { Fighter, Hit } from "./fighter.ts";
import type { Match } from "./match.ts";

const ARROW_SECONDS = 2.5;
const CRATE_SIZE = 1.5;
const CRATE_HEALTH = 55;

/** An arrow in flight. */
export class Projectile {
  private age = 0;
  done = false;
  velocity: Vec3;

  constructor(readonly id: number, readonly shooter: Fighter, readonly info: WeaponInfo, public place: Vec3, direction: Vec3) {
    this.velocity = scale(direction, info.projectileSpeed!);
  }

  step(match: Match, seconds: number): void {
    this.age += seconds;
    if (this.age > ARROW_SECONDS) this.done = true;
    this.velocity.y -= (this.info.gravity ?? 0) * seconds;
    const next = add(this.place, scale(this.velocity, seconds));
    const hit = match.firstHit(this.place, next, this.shooter);
    if (hit) this.land(match, hit.point, hit.target);
    else this.place = next;
  }

  private land(match: Match, at: Vec3, target?: Target): void {
    this.done = true;
    const { damage, crit } = this.shooter.rollDamage(this.info.damage);
    if (this.info.splashRadius) {
      match.explode(at, this.info.splashRadius, damage, this.shooter, this.info.knockback, "blast");
      return;
    }
    target?.takeHit({ damage, crit, at, push: scale(normalized(this.velocity), this.info.knockback), by: this.shooter });
    match.emit({ type: "arrowHit", at, soft: target !== undefined });
  }
}

export const crateSolid = (place: Vec3): Box => new Box(place.x, place.z, place.y, place.y + CRATE_SIZE, CRATE_SIZE / 2, CRATE_SIZE / 2, 0);

/** A supply crate that breaks open and drops power cubes. */
export class Crate {
  readonly solid: Box;
  health = CRATE_HEALTH;

  constructor(readonly match: Match, readonly id: number, readonly place: Vec3) {
    this.solid = crateSolid(place);
  }

  get chest(): Vec3 { return vec(this.place.x, this.place.y + 0.8, this.place.z); }
  get alive(): boolean { return this.health > 0; }

  takeHit(hit: Hit): boolean {
    this.health -= hit.damage;
    this.match.emit({ type: "crate", at: this.chest, broken: this.health <= 0 });
    if (this.health <= 0) this.match.crateBroken(this);
    return true;
  }
}

/** Anything that can be hit. */
export type Target = Fighter | Crate;

/** A floating power cube. shared/data/cubes.json lists the kinds. */
export class PowerCube {
  static readonly REACH = 1.7;
  constructor(readonly id: number, readonly kind: string, readonly place: Vec3) {}
}

/** Gear on the ground. Only the player it dropped for can take it. */
export class LootDrop {
  static readonly REACH = 1.9;
  constructor(readonly id: number, readonly item: GearItem, readonly place: Vec3, readonly owner: string) {}
}

/** A closing wall of energy. Fighters outside it lose health, faster the later it gets. */
export class Storm {
  static readonly TICK = 0.5;
  time = 0;
  radius: number;
  private tickLeft = 0;

  /** schedule holds points of [seconds, radius]. The wall moves smoothly between them. */
  constructor(private readonly schedule: [number, number][]) {
    this.radius = schedule[0][1];
  }

  step(match: Match, seconds: number): void {
    this.time += seconds;
    this.radius = this.radiusAt(this.time);
    this.tickLeft -= seconds;
    if (this.tickLeft > 0) return;
    this.tickLeft = Storm.TICK;
    const damage = (4 + this.time * 0.06) * Storm.TICK;
    for (const fighter of match.living()) {
      if (Math.hypot(fighter.place.x, fighter.place.z) > this.radius) fighter.takeHit({ damage, at: fighter.chest, push: vec() });
    }
  }

  private radiusAt(time: number): number {
    for (let i = 1; i < this.schedule.length; i++) {
      const [fromTime, from] = this.schedule[i - 1], [toTime, to] = this.schedule[i];
      if (time < toTime) return from + ((to - from) * (time - fromTime)) / (toTime - fromTime);
    }
    return this.schedule[this.schedule.length - 1][1];
  }
}

export const nearest = <T extends { place: Vec3 }>(things: Iterable<T>, to: Vec3, within: number): T | undefined => {
  let best: T | undefined, far = within;
  for (const thing of things) {
    const away = distance(thing.place, to);
    if (away < far) {
      best = thing;
      far = away;
    }
  }
  return best;
};
