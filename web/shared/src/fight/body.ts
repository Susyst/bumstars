import { STEP, type Level } from "../level/level.ts";
import { angleBetween, approach, facing, type Vec3, vec } from "../math.ts";
import type { Command } from "./command.ts";

export const GRAVITY = 26;
const JUMP_SPEED = 9.6;
const ACCELERATION = 55;
const AIR_ACCELERATION = 20;
const DODGE_SPEED = 17;
const DODGE_SECONDS = 0.24;
const DODGE_WAIT = 1.4;
const PUSH_FADE = 32;
const TURN_RATE = 14;

/** What a body can do. Comes from gear, skills and what is happening around it. */
export interface Traits { speed: number; gravity: number; dodge: number; extraJumps: number; radius: number; tall: number; attacking: boolean }

/** The moving part of a fighter. Server and client run the same steps, so the client can guess ahead. */
export class Body {
  place = vec();
  velocity = vec();
  push = vec();
  yaw = 0;
  onFloor = true;
  dodgeLeft = 0;
  dodgeWait = 0;
  dodgeYaw = 0;
  airJumps = 0;
  boost = 1;
  boostLeft = 0;

  get dodging(): boolean { return this.dodgeLeft > 0; }

  copyFrom(other: Body): void {
    Object.assign(this, other, { place: { ...other.place }, velocity: { ...other.velocity }, push: { ...other.push } });
  }

  step(command: Command, traits: Traits, level: Level, seconds: number): { jumped: boolean; dodged: boolean } {
    this.dodgeLeft -= seconds;
    this.dodgeWait -= seconds;
    this.boostLeft -= seconds;
    const jumped = this.tryJump(command, traits);
    const dodged = this.tryDodge(command, traits);
    this.accelerate(command, traits, level, seconds);
    this.travel(traits, level, seconds);
    this.turn(command, traits, seconds);
    return { jumped, dodged };
  }

  private tryJump(command: Command, traits: Traits): boolean {
    if (this.onFloor) this.airJumps = traits.extraJumps;
    if (!command.jump || (!this.onFloor && this.airJumps <= 0)) return false;
    if (!this.onFloor) this.airJumps -= 1;
    this.velocity.y = JUMP_SPEED;
    this.onFloor = false;
    return true;
  }

  private tryDodge(command: Command, traits: Traits): boolean {
    if (!command.dodge || this.dodgeWait > 0) return false;
    this.dodgeLeft = DODGE_SECONDS;
    this.dodgeWait = DODGE_WAIT / traits.dodge;
    this.dodgeYaw = Math.hypot(command.moveX, command.moveZ) > 0.1 ? Math.atan2(command.moveX, command.moveZ) : this.yaw;
    return true;
  }

  private accelerate(command: Command, traits: Traits, level: Level, seconds: number): void {
    const pool = level.poolAt(this.place);
    const speed = traits.speed * (this.boostLeft > 0 ? this.boost : 1) * (traits.attacking ? 0.72 : 1) * (pool?.slow ?? 1);
    const size = Math.max(1, Math.hypot(command.moveX, command.moveZ));
    const wantX = (command.moveX / size) * speed, wantZ = (command.moveZ / size) * speed;
    const dx = wantX - this.velocity.x, dz = wantZ - this.velocity.z, far = Math.hypot(dx, dz);
    const change = Math.min(far, (this.onFloor ? ACCELERATION : AIR_ACCELERATION) * seconds);
    if (far > 1e-6) {
      this.velocity.x += (dx / far) * change;
      this.velocity.z += (dz / far) * change;
    }
    if (this.dodging) {
      const way = facing(this.dodgeYaw);
      this.velocity.x = way.x * DODGE_SPEED;
      this.velocity.z = way.z * DODGE_SPEED;
    }
    this.velocity.y -= GRAVITY * traits.gravity * seconds;
    if (this.push.y > 0) {
      this.velocity.y += this.push.y;
      this.push.y = 0;
      this.onFloor = false;
    }
    const pushed = Math.hypot(this.push.x, this.push.z), left = approach(pushed, 0, PUSH_FADE * seconds) / (pushed || 1);
    this.push.x *= left;
    this.push.z *= left;
  }

  private travel(traits: Traits, level: Level, seconds: number): void {
    const before = this.place;
    const spot = level.slide(before, before.x + (this.velocity.x + this.push.x) * seconds, before.z + (this.velocity.z + this.push.z) * seconds, traits.radius, traits.tall);
    let y = before.y + this.velocity.y * seconds;
    if (this.velocity.y > 0) {
      const ceiling = level.ceilingAt(spot.x, spot.z, before.y + traits.tall);
      if (y + traits.tall > ceiling) {
        y = ceiling - traits.tall;
        this.velocity.y = 0;
      }
    }
    const ground = level.groundAt(spot.x, spot.z, before.y);
    // Feet stay on the ground when walking downhill or down stairs.
    if (y <= ground || (this.onFloor && this.velocity.y <= 0 && before.y - ground < STEP)) {
      y = ground;
      this.velocity.y = 0;
      this.onFloor = true;
    } else {
      this.onFloor = false;
    }
    this.place = vec(spot.x, y, spot.z);
  }

  private turn(command: Command, traits: Traits, seconds: number): void {
    let wanted: number | undefined;
    if (this.dodging) wanted = this.dodgeYaw;
    else if (traits.attacking) wanted = Math.atan2(command.aim.x - this.place.x, command.aim.z - this.place.z);
    else if (Math.hypot(command.moveX, command.moveZ) > 0.05) wanted = Math.atan2(command.moveX, command.moveZ);
    if (wanted !== undefined) this.yaw += angleBetween(this.yaw, wanted) * (1 - Math.exp(-TURN_RATE * seconds));
  }

  shove(push: Vec3): void {
    this.push = vec(this.push.x + push.x, this.push.y + push.y * 0.35, this.push.z + push.z);
  }
}
