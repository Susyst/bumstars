import { clamp, facing, normalized, sub, type Vec3, vec } from "../math.ts";
import type { FighterStats } from "../progress/stats.ts";
import { CUBES, WEAPONS } from "../tables.ts";
import { Body, type Traits } from "./body.ts";
import { type Command, idle } from "./command.ts";
import type { Controller } from "./controllers.ts";
import type { FighterData } from "./fighter_data.ts";
import type { Match } from "./match.ts";
import { CHARGE_PER_DAMAGE, FULL_CHARGE, type SuperAbility, superFor } from "./supers.ts";
import { type Weapon, weaponFor } from "./weapon.ts";

const CRITICAL_DAMAGE = 1.75;
/** Healing starts this long after the last hit. */
const REST_BEFORE_HEALING = 3;
const SECOND_WIND_HEALTH = 0.35;
const POOL_TICK = 0.5;

export interface Hit { damage: number; at: Vec3; push: Vec3; by?: Fighter; crit?: boolean }

/** Any hero or robot. Follows its command and owns its health, weapon and super. */
export class Fighter {
  readonly body = new Body();
  readonly weapon: Weapon;
  readonly super?: SuperAbility;
  /** Gear, skills, cubes and twists together. */
  readonly stats: FighterStats;
  /** Kind of cube to how many this fighter carries. */
  readonly cubes: Record<string, number> = {};
  command: Command = idle();
  health: number;
  maxHealth: number;
  kills = 0;
  lastAttacker?: Fighter;
  private sinceHit = 100;
  private secondWindsUsed = 0;
  private poolTick = 0;

  constructor(readonly match: Match, readonly id: number, readonly data: FighterData, readonly team: number, readonly color: string, public controller: Controller, readonly owner?: string) {
    this.stats = data.stats.copy();
    this.stats.add(match.sharedBonuses);
    this.maxHealth = data.maxHealth * this.stats.factor("health");
    this.health = this.maxHealth;
    this.weapon = weaponFor(WEAPONS[data.weapon], this);
    this.super = data.super ? superFor(data.super, this) : undefined;
  }

  get alive(): boolean { return this.health > 0; }
  get place(): Vec3 { return this.body.place; }
  get chest(): Vec3 { return vec(this.place.x, this.place.y + 1.25 * this.data.scale, this.place.z); }

  get aim(): Vec3 {
    const way = sub(this.command.aim, this.chest);
    return Math.hypot(way.x, way.y, way.z) > 0.5 ? normalized(way) : facing(this.body.yaw);
  }

  traits(): Traits {
    return {
      speed: this.data.speed * this.stats.factor("speed"), gravity: this.match.gravity, dodge: this.stats.factor("dodge"), extraJumps: Math.round(this.stats.of("extra_jumps")),
      radius: 0.5 * this.data.scale, tall: 2.1 * this.data.scale, attacking: this.weapon.isAttacking,
    };
  }

  step(seconds: number): void {
    if (!this.alive) {
      this.body.step(idle(), this.traits(), this.match.level, seconds);
      return;
    }
    this.controller.think(this, this.command, seconds);
    const { jumped, dodged } = this.body.step(this.command, this.traits(), this.match.level, seconds);
    if (jumped && !this.body.onFloor) this.match.emit({ type: "dust", at: this.place, size: 0.5 });
    if (dodged) {
      this.weapon.cancel();
      this.match.emit({ type: "action", id: this.id, animation: "roll", seconds: 0.42 });
    }
    if (!this.body.dodging) this.weapon.tick(seconds, this.command.attack);
    this.super?.tick(seconds, this.command.super);
    this.command.jump = this.command.dodge = this.command.super = false;
    this.healSlowly(seconds);
    this.feelPool(seconds);
    if (this.place.y < this.match.level.spec.fallHeight) this.die();
  }

  // --- Damage ---

  get damageFactor(): number { return this.stats.factor("damage"); }

  /** The damage of one hit, which is sometimes critical. */
  rollDamage(base: number): { damage: number; crit: boolean } {
    const crit = this.match.random.chance(this.stats.of("crit"));
    return { damage: base * this.damageFactor * (crit ? CRITICAL_DAMAGE : 1), crit };
  }

  takeHit(hit: Hit): boolean {
    if (!this.alive || this.body.dodging) return false;
    const { by } = hit;
    if (by && by !== this && !this.match.mode.canHurt(by, this)) return false;
    const amount = hit.damage * this.stats.damageTaken();
    if (by && by !== this) {
      this.lastAttacker = by;
      by.super?.addCharge(amount * CHARGE_PER_DAMAGE * by.stats.factor("super_charge"));
      if (by.alive) by.heal(amount * by.stats.of("life_steal"));
    }
    this.body.shove(vec(hit.push.x / this.data.scale, hit.push.y / this.data.scale, hit.push.z / this.data.scale));
    this.sinceHit = 0;
    this.match.emit({ type: "hurt", id: this.id, amount: Math.max(1, Math.round(amount)), at: hit.at, by: by?.id, crit: hit.crit });
    if (amount >= this.health && this.useSecondWind()) return true;
    this.health = Math.max(this.health - amount, 0);
    if (this.health <= 0) this.die();
    return true;
  }

  heal(amount: number): void {
    if (this.alive) this.health = Math.min(this.health + amount, this.maxHealth);
  }

  private die(): void {
    this.health = 0;
    this.weapon.cancel();
    this.match.fighterDied(this, this.lastAttacker);
  }

  private useSecondWind(): boolean {
    if (this.secondWindsUsed >= Math.round(this.stats.of("second_wind"))) return false;
    this.secondWindsUsed += 1;
    this.heal(this.maxHealth * SECOND_WIND_HEALTH);
    this.match.emit({ type: "words", at: this.chest, text: "SECOND WIND", color: "#45d98a" });
    return true;
  }

  private healSlowly(seconds: number): void {
    this.sinceHit += seconds;
    if (this.sinceHit > REST_BEFORE_HEALING) this.heal(this.maxHealth * this.stats.of("regen") * seconds);
  }

  private feelPool(seconds: number): void {
    const pool = this.match.level.poolAt(this.place);
    this.poolTick = pool ? this.poolTick - seconds : 0;
    if (!pool || this.poolTick > 0) return;
    this.poolTick = POOL_TICK;
    if (pool.damage > 0) this.takeHit({ damage: pool.damage * POOL_TICK, at: this.place, push: vec(0, 3, 0) });
  }

  // --- Power cubes ---

  get cubeCount(): number { return Object.values(this.cubes).reduce((sum, count) => sum + count, 0); }

  collectCube(kind: string): void {
    const info = CUBES[kind];
    const strength = this.stats.factor("cube_power");
    this.cubes[kind] = (this.cubes[kind] ?? 0) + 1;
    this.stats.add(info.stats, strength);
    const extra = this.data.maxHealth * (info.stats.health ?? 0) * strength;
    this.maxHealth += extra;
    this.heal(extra + this.maxHealth * (info.heal ?? 0));
    this.super?.addCharge(FULL_CHARGE * (info.super ?? 0));
  }

  get healthShare(): number { return clamp(this.health / this.maxHealth, 0, 1); }
}
