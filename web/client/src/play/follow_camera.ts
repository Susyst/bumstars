import { PerspectiveCamera, Vector3 } from "three";
import { type Level, type Vec3, vec } from "@bumstars/shared";

const DISTANCE = 4.9;
const SHOULDER = 0.9;
const HEIGHT = 2.0;
const AIM_RANGE = 90;
const MOUSE_SPEED = 0.0024;

/** Third-person camera over the shoulder. Also works out what the crosshair points at. */
export class FollowCamera extends PerspectiveCamera {
  yaw = 0;
  pitch = -0.16;
  /** Mouse speed, 1 is normal. */
  sensitivity = 1;
  private shaking = 0;
  private distance = DISTANCE;
  private readonly forward = new Vector3();
  private readonly right = new Vector3();

  constructor() {
    super(66, 1, 0.1, 1500);
    this.rotation.order = "YXZ";
  }

  turn(x: number, y: number): void {
    this.yaw -= x * MOUSE_SPEED * this.sensitivity;
    this.pitch = Math.min(Math.max(this.pitch - y * MOUSE_SPEED * this.sensitivity, -1.25), 0.7);
  }

  shake(strength: number): void {
    this.shaking = Math.min(this.shaking + strength, 0.7);
  }

  shakeFrom(at: Vec3, strength: number): void {
    this.shake(strength * Math.min(Math.max(1 - this.position.distanceTo(new Vector3(at.x, at.y, at.z)) / 35, 0), 1));
  }

  follow(target: Vec3, level: Level, seconds: number): void {
    this.rotation.set(this.pitch, this.yaw, 0);
    this.updateMatrixWorld();
    this.getWorldDirection(this.forward);
    this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const pivot = vec(target.x, target.y + HEIGHT, target.z);
    const side = this.unlessBlocked(level, pivot, vec(pivot.x + this.right.x * SHOULDER, pivot.y, pivot.z + this.right.z * SHOULDER));
    const wanted = vec(side.x - this.forward.x * DISTANCE, side.y - this.forward.y * DISTANCE, side.z - this.forward.z * DISTANCE);
    const hit = level.trace(side, wanted), free = hit ? Math.max(hit.share * DISTANCE - 0.35, 0.4) : DISTANCE;
    // Close in at once, but back away softly.
    this.distance = free < this.distance ? free : this.distance + (free - this.distance) * (1 - Math.exp(-6 * seconds));
    this.position.set(side.x, side.y, side.z).addScaledVector(this.forward, -this.distance);
    this.position.y = Math.max(this.position.y, level.landAt(this.position.x, this.position.z) + 0.25);
    this.jolt(seconds);
    this.updateMatrixWorld();
  }

  private unlessBlocked(level: Level, from: Vec3, to: Vec3): Vec3 {
    return level.trace(from, vec(from.x + (to.x - from.x) * 1.4, to.y, from.z + (to.z - from.z) * 1.4)) ? from : to;
  }

  /** Two crossed waves feel like a jolt. Random steps would only buzz. */
  private jolt(seconds: number): void {
    this.shaking = Math.max(0, this.shaking - seconds * 1.6);
    const time = performance.now() * 0.03, power = this.shaking * this.shaking * 0.5;
    this.position.addScaledVector(this.right, Math.sin(time * 1.7) * power);
    this.position.y += Math.sin(time * 2.3) * power;
  }

  /** The place under the crosshair. Starts level with the fighter, so that things behind the fighter are ignored. */
  aimPoint(level: Level, targets: { place: Vec3; scale: number }[]): Vec3 {
    const start = this.position.clone().addScaledVector(this.forward, this.distance), end = start.clone().addScaledVector(this.forward, AIM_RANGE);
    let share = level.trace(start, end)?.share ?? 1;
    for (const { place, scale } of targets) {
      const x = place.x - start.x, y = place.y + 1.1 * scale - start.y, z = place.z - start.z;
      const along = x * this.forward.x + y * this.forward.y + z * this.forward.z;
      if (along < 0 || along / AIM_RANGE > share) continue;
      if (Math.hypot(x - this.forward.x * along, (y - this.forward.y * along) * 0.55, z - this.forward.z * along) < 0.6 * scale) share = along / AIM_RANGE;
    }
    const point = start.addScaledVector(this.forward, AIM_RANGE * share);
    return vec(point.x, point.y, point.z);
  }
}
