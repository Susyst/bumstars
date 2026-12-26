import { add, lerp, normalized, scale, sub, turned, vec } from "../math.ts";
import type { Fighter } from "./fighter.ts";
import { BowWeapon } from "./weapon.ts";

export const FULL_CHARGE = 100;
export const CHARGE_PER_DAMAGE = 0.55;

/** Base class for a super: fills up over time and by dealing damage, then fires once. */
export abstract class SuperAbility {
  charge = 0;

  constructor(protected readonly wielder: Fighter) {}

  protected abstract perform(): void;

  get isReady(): boolean { return this.charge >= FULL_CHARGE; }
  addCharge(amount: number): void { this.charge = Math.min(this.charge + amount, FULL_CHARGE); }

  tick(seconds: number, wanted: boolean): void {
    this.addCharge(this.wielder.data.superPerSecond * this.wielder.stats.factor("super_charge") * seconds);
    if (!wanted || !this.isReady) return;
    this.charge = 0;
    this.wielder.match.emit({ type: "sound", name: "super", at: this.wielder.place });
    this.perform();
  }

  /** Supers grow with everything that makes normal hits stronger, and with their own bonus. */
  protected damage(base: number): number {
    return base * this.wielder.damageFactor * this.wielder.stats.factor("super_damage");
  }

  protected act(animation: string, seconds: number): void {
    this.wielder.match.emit({ type: "action", id: this.wielder.id, animation, seconds });
  }

  /** Runs later, unless the wielder has been knocked out by then. */
  protected later(seconds: number, what: () => void): void {
    this.wielder.match.after(seconds, () => { if (this.wielder.alive) what(); });
  }
}

/** Slams the ground, hurting and launching everyone close by. Shows a warning ring first. */
class GroundSlam extends SuperAbility {
  protected perform(): void {
    const { match, data, color } = this.wielder;
    const windup = 0.55, radius = 6 * lerp(1, data.scale, 0.6);
    this.act("two_handed_overhead_slam", windup * 1.9);
    match.emit({ type: "warning", at: this.wielder.place, radius, seconds: windup, color });
    this.later(windup, () => match.explode(this.wielder.place, radius, this.damage(45), this.wielder, 12, "slam"));
  }
}

/** Spins for a while, hitting everyone nearby several times. */
class SpinAttack extends SuperAbility {
  protected perform(): void {
    const { match, body, id } = this.wielder;
    const turns = 6, secondsPerTurn = 0.32;
    this.act("two_handed_horizontal_swing", turns * secondsPerTurn);
    match.emit({ type: "spin", id, turns, seconds: turns * secondsPerTurn });
    body.boost = 1.45;
    body.boostLeft = turns * secondsPerTurn;
    for (let i = 1; i <= turns; i++) this.later(i * secondsPerTurn, () => this.whirl());
  }

  private whirl(): void {
    const { match, chest, place, color } = this.wielder;
    match.emit({ type: "strike", at: chest, yaw: match.random.between(0, 6.28), reach: 3.8, landed: true, color });
    for (const target of match.targetsNear(chest, 3.8, this.wielder)) {
      target.takeHit({ damage: this.damage(17), at: target.chest, push: scale(normalized(sub(target.place, place)), 3), by: this.wielder });
    }
  }
}

/** Shoots a wide fan of arrows and grants a burst of speed. */
class ArrowFan extends SuperAbility {
  protected perform(): void {
    const { body, aim, weapon } = this.wielder;
    this.act("two_hand_blast", 0.5);
    body.boost = 1.35;
    body.boostLeft = 2.5;
    if (!(weapon instanceof BowWeapon)) return;
    for (let i = 0; i < 9; i++) {
      const way = turned(aim.x, aim.z, ((i - 4) * 6 * Math.PI) / 180);
      weapon.shoot(vec(way.x, aim.y, way.z));
    }
  }
}

/** Calls a beam down from orbit where the wielder is aiming, after a short warning. */
class OrbitalStrike extends SuperAbility {
  protected perform(): void {
    const { match, place, command, color } = this.wielder;
    const delay = 0.7, radius = 5, farthest = 26;
    this.act("two_hand_blast", 0.9);
    const way = sub(command.aim, place), far = Math.hypot(way.x, way.z);
    const target = add(place, scale(way, Math.min(1, farthest / (far || 1))));
    target.y = match.level.groundAt(target.x, target.z, target.y + 3);
    match.emit({ type: "warning", at: target, radius, seconds: delay, color });
    this.later(delay, () => match.explode(target, radius, this.damage(58), this.wielder, 8, "beam"));
  }
}

const SUPERS: Record<string, new (wielder: Fighter) => SuperAbility> = { ground_slam: GroundSlam, spin_attack: SpinAttack, bolt_fan: ArrowFan, orbital_strike: OrbitalStrike };

export const superFor = (id: string, wielder: Fighter): SuperAbility => new SUPERS[id](wielder);
