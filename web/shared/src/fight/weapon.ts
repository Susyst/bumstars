import { add, normalized, scale, vec, type Vec3 } from "../math.ts";
import type { WeaponInfo } from "../tables.ts";
import type { Fighter } from "./fighter.ts";

/** Base class for weapons: handles timing, and subclasses decide what a strike does. */
export abstract class Weapon {
  private cooldown = 0;
  private windupLeft = -1;
  private combo = 0;

  constructor(readonly info: WeaponInfo, protected readonly wielder: Fighter) {}

  protected abstract strike(): void;

  get isAttacking(): boolean { return this.cooldown > this.info.secondsPerAttack * 0.35; }
  cancel(): void { this.windupLeft = -1; }

  tick(seconds: number, wantsAttack: boolean): void {
    const quick = this.wielder.stats.factor("attack_speed");
    this.cooldown -= seconds * quick;
    if (this.windupLeft >= 0) {
      this.windupLeft -= seconds * quick;
      if (this.windupLeft < 0) this.strike();
    } else if (wantsAttack && this.cooldown <= 0) {
      const { secondsPerAttack, windup, animations } = this.info;
      this.cooldown = secondsPerAttack;
      this.windupLeft = windup;
      this.wielder.match.emit({ type: "attack", id: this.wielder.id, animation: animations[this.combo % animations.length], seconds: secondsPerAttack / quick, windup: windup / quick });
      this.combo += 1;
    }
  }
}

/** Hits everything in an arc in front of the wielder. */
export class MeleeWeapon extends Weapon {
  protected strike(): void {
    const { match, chest, aim, body, color, data } = this.wielder;
    const reach = this.info.reach!;
    const forward = normalized(vec(aim.x, 0, aim.z));
    let landed = false;
    for (const target of match.targetsNear(chest, reach, this.wielder)) {
      const dx = target.place.x - body.place.x, dz = target.place.z - body.place.z, far = Math.hypot(dx, dz);
      const angle = Math.acos(Math.min(Math.max((dx * forward.x + dz * forward.z) / (far || 1), -1), 1)) * (180 / Math.PI);
      if (far > 1.2 * data.scale && angle > this.info.arcDegrees! / 2) continue;
      const push = scale(far > 0.01 ? vec(dx / far, 0, dz / far) : forward, this.info.knockback);
      const at = add(chest, scale(aim, Math.min(reach * 0.75, Math.max(far - 0.4, 0.5))));
      landed = target.takeHit({ ...this.wielder.rollDamage(this.info.damage), at, push, by: this.wielder }) || landed;
    }
    match.emit({ type: "strike", at: chest, yaw: Math.atan2(forward.x, forward.z), reach, landed, color });
  }
}

/** Shoots an arrow at the wielder's aim point. */
export class BowWeapon extends Weapon {
  protected strike(): void {
    this.shoot(this.wielder.aim);
  }

  shoot(direction: Vec3): void {
    const { chest, match } = this.wielder;
    match.shoot(this.wielder, this.info, add(chest, scale(direction, 0.8)), direction);
  }
}

export function weaponFor(info: WeaponInfo, wielder: Fighter): Weapon {
  return info.behaviour === "bow" ? new BowWeapon(info, wielder) : new MeleeWeapon(info, wielder);
}
